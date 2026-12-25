from decimal import Decimal
from pathlib import Path
import pytest
from fastapi.testclient import TestClient
import main
import middlewares.security as security
from jury_v2.inference import review, split
from jury_v2.interactions import check

SAMPLES = Path(__file__).resolve().parents[2] / 'contract-review-samples'
A, B = [(SAMPLES / f'Archive-{name}.txt').read_text(encoding='utf-8-sig') for name in ('A', 'B')]


def fees(text):
    return [f for f in check(list(split(text))) if f['kind'] == 'peak_capacity']


def test_change_of_billable_party():
    bill, = fees(A)
    assert bill['references'] == ['1', '2', '3', '5', '8', '9']
    assert Decimal(bill['calculation']['additional_inr']) == 76800
    assert Decimal(bill['calculation']['estimated_total_inr']) == 196800
    assert not fees(B)


def test_new_rate_numbers_and_duration():
    changed = (A.replace('INR 4 per', 'INR 2.50 per').replace('1,800 GB', '1,400 GB')
               .replace('1 January 2027', '1 July 2027').replace('9. Return', '17. Return'))
    bill, = fees(changed)
    assert '17' in bill['references']
    assert Decimal(bill['calculation']['additional_inr']) == 12000
    above = fees(A.replace('1,800 GB', '2,500 GB'))[0]['calculation']
    assert Decimal(above['additional_inr']) == 120000
    assert 'estimated_total_inr' not in above


@pytest.mark.parametrize('before,after', [
    ('GB of capacity', 'TB of capacity'), ('1,800 GB', '900 GB'),
    ('1 January 2027', '2 January 2027'), ('15:00', '09:12'),
    ('assigned to the Customer. The Provider will remove', 'unassigned. The Provider will remove'),
    ('counts separately', 'is excluded'), ('for every month', 'for the final month'),
    ('INR 4 per', 'USD 4 per'), ('On 31 December the Provider', 'After expiry the Provider'),
    ('assigned to the Customer. The Provider will remove', 'assigned to the Customer but excluded from billing. The Provider will remove'),
])
def test_no_unjustified_amount(before, after):
    assert before in A
    assert not fees(A.replace(before, after))


def test_renewal():
    doc = ('Section 3. This service renews automatically.\n'
           'Section 7 Cancellation notice is due 90 days before renewal.\n'
           'Section 11 Fee increases are announced 30 days before renewal.\n'
           'Section 12 The only cancellation portal opens 20 days before renewal.')
    results = list(check(list(split(doc))))
    assert {x['kind'] for x in results} == {'renewal_price', 'renewal_portal'}
    price = next(f for f in results if f['kind'] == 'renewal_price')
    assert price['references'] == ['3', '7', '11']
    assert '60 days after' in price['message']
    assert not list(check(list(split(doc.replace('90 days', '12 days')))))
    assert not list(check(list(split(doc.replace('renews automatically', 'does not automatically renew')))))


def test_explicit_vs_negated_and_long_input():
    assert not review('Neither party accepts unlimited liability.')['findings']
    assert review('The customer accepts unlimited liability.')['findings'][0]['kind'] == 'uncapped'
    result = review('Commercial services. ' * 130 + 'The supplier may raise fees without notice.')
    assert result['findings'][0]['kind'] == 'price_change'
    with pytest.raises(ValueError):
        review('x' * 250001)
    with pytest.raises(ValueError):
        review('Line of prose\n' * 1025)


def test_default_api_and_file(monkeypatch):
    monkeypatch.setenv('CONTRACT_REVIEW_ENGINE', 'classic')
    monkeypatch.setenv('CONTRACT_REVIEW_MODEL_PATH', 'missing-path')
    monkeypatch.setattr(security, '_ALLOWED_API_KEYS', {'ephemeral'})
    with TestClient(main.app) as client:
        assert client.get('/health').json()['data']['engine'].startswith('2.')
        reports = []
        for text in (A, B):
            response = client.post('/contract-review/analyze', headers={'X-API-Key': 'ephemeral'},
                                   files={'file': ('archive.txt', text.encode(), 'text/plain')})
            assert response.status_code == 200
            data = response.json()
            assert data['source'] == 'ml'
            assert all(r['ml_source'] == 'ml' and r['topic'] and r['reference'] for r in data['clause_results'])
            assert any(f['kind'] == 'cap_exception' for f in data['data']['findings'])
            reports.append(data)
        assert reports[0]['risk_score'] >= 70 > reports[1]['risk_score']
        assert '76,800' in reports[0]['summary'] and '76,800' not in reports[1]['summary']
        assert reports[1]['high_risk_clauses'] == 0
        short = client.post('/contract-review/analyze', headers={'X-API-Key': 'ephemeral'},
                            data={'contract_text': 'Payment is due within 30 days.'}).json()
        assert short['risk_level'] != 'high'


def test_unrelated_sections_do_not_change_prediction():
    from jury_v2.inference import predict
    row = ('2', 'The buyer accepts uncapped responsibility for consequential losses.')
    assert predict([row])[0] == predict([('1', A), row])[1]


def test_safe_html_and_ambiguous_amount():
    from jury_v2.__main__ import render
    doc = A + '\n11. Amendment\nAdditional capacity costs INR 6 per GB per month.'
    assert not fees(doc)
    page = render(review('An example with <script>bad()</script>.'), '<unsafe>')
    assert '<script>' not in page and '&lt;unsafe&gt;' in page


def test_indemnity_scope_and_explicitly_uncapped_exposure():
    from services.indian_rules_enhanced import check_indemnity
    assert check_indemnity("Indemnity applies to proven third-party claims.").startswith("Medium Risk")
    assert not check_indemnity("Indemnity is capped at the previous year's fees.")
    assert check_indemnity("Each party provides indemnity for direct losses without any cap.").startswith("High Risk")
