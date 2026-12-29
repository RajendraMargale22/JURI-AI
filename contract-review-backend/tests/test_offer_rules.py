"""Handwritten challenge data only. Expected risks are independent of model scores."""
import json
from pathlib import Path

import pytest

from jury_v2.inference import review
from jury_v2.offer_rules import RULES
from routes.contract_review import _run_v2

OFFERS = Path(__file__).resolve().parents[2] / 'contract-review-samples' / 'employment'
KEY = {folder / (name + '.txt'): risks for folder in (OFFERS, OFFERS / 'holdout')
       for name, risks in json.loads((folder / 'expected.json').read_text(encoding='utf8')).items()}


@pytest.mark.parametrize('name,expected', KEY.items())
def test_offer_signals_and_evidence(name, expected):
    result = _run_v2(name.read_text(encoding='utf8'), None)
    rows = {r.reference: r for r in result.clause_results}
    matches = result.data['findings']
    assert len(matches) == len(expected)
    assert {f['kind']: sorted(int(ref) for ref in f['references']) for f in matches} == expected
    # A model can flag a supporting section as well as the main finding.
    assert result.risky_clauses >= len(expected)
    cited = {ref for f in matches for ref in f['references']}
    assert all(r.reference in cited for r in rows.values() if r.final_risk_level in ('medium', 'high'))
    for f in matches:
        anchor = rows[f['references'][-1]]
        assert anchor.final_risk_level == f['level']
        assert f['message'] in ' '.join(anchor.indian_risks)
        assert f['action'] and anchor.topic != 'Unclassified'
    if not expected:
        assert result.risk_score == 0
    if name.stem == '05-Delta':
        assert '30-month' in result.summary


def test_every_rule_has_cases_and_unique_id():
    ids = {r.kind for r in RULES}
    assert len(ids) == len(RULES)
    extra = json.loads((OFFERS.parent / 'benchmark-213/key.json').read_text())
    assert ids <= ({k for expected in KEY.values() for k in expected}
                   | {k for case in extra.values() for k in case['labels'].values()})


@pytest.mark.parametrize('clause', [
    'Targets cannot be changed retroactively for prior quarters.',
    'The company may execute deeds on your behalf after termination only with your written consent.',
    'Rejecting a new work location is never treated as voluntary departure.',
    'Your option exercise period will not expire on termination.',
    'This software trial period renews indefinitely for subscribers.',
    'The employer will not repurchase vested shares at cost on departure.',
    'Any payroll deficit is a debt of the employer. Future commissions are paid monthly.',
    'We may erase all content from a company phone. Your personal device is never managed.',
    'We will not withhold final salary pending client approval indefinitely.',
    'The firm may hold an annual review. The employee owns all previous work.',
    'You are free to decline a transfer. Resignation requires a signed letter.',
    'The company waives the obligation to return the gross retention bonus on termination.',
    'The notice period is 30 days. Vested commissions are paid as earned.',
    'Any proposed marketing use of a synthetic voice replica after departure requires separate written consent.',
])
def test_no_collateral_flags(clause):
    assert not review(clause)['findings']


@pytest.mark.parametrize('source', [
    '1. The firm funds a training programme.',
    '2. We fund an equipment loan.',
    '2. The firm pays for your training and a relocation allowance.',
    '2. The firm pays for your training.\n2. The firm will provide lunch.',
])
def test_missing_ambiguous_or_unrelated_reference(source):
    text = source + '\n4. If you resign within 24 months you must repay the entire amount in Section 2.'
    assert not review(text)['findings']


def test_no_unrelated_primary_evidence():
    report = review('1. We fund training.\n2. A joining bonus is paid on Monday.\n'
                    '3. You must repay the gross joining bonus in full on resignation.')
    finding, = report['findings']
    assert finding['references'] == ['2', '3']
    assert finding['kind'] == 'gross_clawback'

@pytest.mark.parametrize('clause,restricted', [
    ('You may join a competitor after termination.', False),
    ('Payment will be made within India after resignation.', False),
    ('After leaving you shall not join a competing business for two years.', True),
    ('The employee may not work for a competitor after resignation.', True),
])
def test_competition_requires_a_restriction(clause, restricted):
    from services.indian_rules_enhanced import check_non_compete
    assert bool(check_non_compete(clause)) == restricted

@pytest.mark.parametrize('clause,kind', [
    ('On departure vested stock may be bought back at the original purchase cost.', 'equity_buyback'),
    ('We may examine private drives used by other household members.', 'household_data'),
    ('The employer may scan cloud storage owned by your spouse.', 'household_data'),
])
def test_new_rule_evidence(clause, kind):
    result = review('6. ' + clause)
    assert [(f['kind'], f['references']) for f in result['findings']] == [(kind, ['6'])]


@pytest.mark.parametrize('clause', [
    'Vested shares may be bought back at the higher of original purchase price and market value.',
    'Vested shares will never be bought back at cost.',
    'Only company laptops may be searched. Household computers are excluded.',
    'The employer cannot access household members\u2019 private cloud files.',
    'A family member may request access to their own personal account.',
])
def test_protected_property(clause):
    assert not review(clause)['findings']


def test_inaccessible_channel_deadline():
    a = '4. Notices are considered served when posted on the employee portal.'
    b = '6. The employee portal is disabled on termination.'
    c = '7. You have two business days after service to appeal.'
    def lockouts(*parts):
        return [f for f in review('\n'.join(parts))['findings'] if f['kind'] == 'inaccessible_notice']
    assert lockouts(a, b, c)[0]['references'] == ['4', '6', '7']
    assert not lockouts(a, b)
    assert not lockouts(a, b.replace('employee portal', 'company mailbox'), c)
    assert not lockouts(a, b.replace('is disabled', 'is not disabled'), c)
    assert not lockouts(a, b, c, '8. The appeal deadline is paused until access is restored.')
    assert not lockouts(a + ' A copy goes to your personal email.', b, c)


def test_model_runs_without_rules():
    from jury_v2.inference import predict
    text = 'The operator can change the charges at its sole discretion without notice or recourse.'
    row, = predict([('1', text)])
    assert 'contract_exposure' in row['ml_signals']
    assert row['exposure_margin'] >= 0 and row['ml_confidence'] is None
    assert row['evidence'] == text
    assert row['indian_risks'] == [] and row['ml_risk_level'] == 'medium'
