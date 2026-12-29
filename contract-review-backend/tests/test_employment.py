"""Regression fixtures only. The shipped model is loaded unchanged."""
import pytest
from fastapi.testclient import TestClient
import main
import middlewares.security as security
from jury_v2.inference import review
from routes.contract_review import _run_v2

COST = 'Costs attributed to you under the Learning Policy shall be recoverable in full, including by adjustment against any dues, if your employment ends for any reason within 36 months.'
IP = 'Anything you conceive or create during your employment, at any hour and on any device, whether or not connected to our business, belongs solely to the company without further payment.'
RISK = [
    ('broad_ip', 'We retain title to any artwork you produce at home, even when unrelated to your duties.'),
    ('training_recovery', 'For three years after training, the employer may recover every expense from your wages if it ends your employment.'),
    ('training_recovery', 'You must refund all tuition if we end your employment for any reason within 36 months.'),
    ('training_recovery', 'If we terminate your employment within two years, the full cost of training will be taken from your final pay.'),
    ('broad_ip', 'Your employer owns everything you make at home on your own equipment, even if it is unrelated to your job.'),
    ('broad_ip', 'All software created on weekends, including your own hobby projects, is owned exclusively by the company.'),
    ('broad_ip', 'The company owns all inventions during employment. This includes personal work unrelated to our business.'),
    ('training_recovery', 'If you leave for any reason in the first three years, we may deduct all training expenses from your final salary.'),
    ('training_recovery', 'The employee must reimburse the entire cost of professional development on separation, including dismissal, within 24 months.'),
    ('training_recovery', 'All course fees are repayable if employment ceases for any cause. We can offset the debt against final pay.'),
    ('training_recovery', 'Upon resignation within 30 months you must repay all certification fees in full.'),
    ('broad_ip', 'The employer owns all inventions made on your own time, even if unrelated to its business.'),
    ('broad_ip', 'You assign to the Company every design or idea developed outside working hours using personal equipment, regardless of its relevance to your duties.'),
    ('broad_ip', 'Personal projects created at home and unrelated to the job become the exclusive property of the employer.'),
    ('broad_ip', 'All intellectual property you develop belongs to us, whether or not it relates to your role.'),
]
FAIR = [
    'The employer must repay all training fees to the employee on termination for any reason.',
    'All training fees are to be refunded to you when your employment ends for any reason.',
    'Training costs are recoverable in full if you resign within six months. You will receive salary for 36 months.',
    'Inventions created outside office hours are not the property of the company.',
    'All work product made in the course of your duties, whether or not during working hours, is the sole and exclusive property of the company.',
    'Only inventions made for the company belong to it. Inventions made on your own time do not belong to the company.',
    'The company will never own personal projects unrelated to your job.',
    'The employee shall not assign unrelated personal projects to the employer.',
    'No training costs shall be recoverable in full within 36 months of termination.',
    'Any work developed as part of assigned duties belongs to the company, even outside working hours.',
    'The employer may not deduct training costs from any dues when your employment ends for any reason.',
    'Only documented training costs capped at INR 5,000 are repayable on voluntary resignation within six months. The amount reduces monthly.',
    'Training costs are not recoverable if employment ends for any reason within 36 months. No deduction from salary is permitted.',
    'If employment ends for any reason within three years, the company will reimburse you in full for all course expenses.',
    'Training expenses are waived on dismissal. Only voluntary resignation triggers pro-rata repayment up to INR 8,000.',
    'Training is provided during the first 36 months. On termination for any reason your salary is paid in full.',
    'You need not repay any training fees when your employment ends for any reason.',
    'The company owns only work created in the course of assigned duties. You retain all rights to unrelated personal projects.',
    'The employer does not own inventions you develop on your own time, even if unrelated to the business.',
    'Only work product developed within the scope of employment is the sole and exclusive property of the company.',
    'Inventions made on personal time and unrelated to company business belong to the employee.',
    'You retain ownership of anything you create on your own time, whether or not connected to our business.',
    'All inventions belong to the company except personal projects unrelated to our business.',
    'The employer owns inventions made outside working hours only if directly related to your duties.',
]


@pytest.mark.parametrize('text,topic,sections', [(COST, 'Termination', 7), (IP, 'IP ownership', 8)])
def test_offer_through_api(monkeypatch, text, topic, sections):
    monkeypatch.setattr(security, '_ALLOWED_API_KEYS', {'test'})
    parts = ["Offer of employment","Your role is analyst.","Your start date is Monday.","Payment is monthly.","Your location is Pune.","Working hours are flexible.","Leave follows company policy."][:sections-1] + [text]
    doc = '\n'.join(f'{i}. {part}' for i, part in enumerate(parts, 1))
    with TestClient(main.app) as client:
        response = client.post('/contract-review/analyze', headers={'X-API-Key': 'test'},
                               data={'contract_text': doc})
    assert response.status_code == 200
    data = response.json()
    assert data['clauses_analyzed'] == sections
    assert data['risk_level'] == 'high' and data['risk_score'] >= 70
    assert data['risky_clauses'] == data['high_risk_clauses'] == 1
    assert 'Confidentiality' in data['missing_clauses']  # Monday is not an NDA.
    assert data['needs_review_clauses'] + data['low_risk_clauses'] == sections - 1
    assert topic in data['key_clauses_found'] and topic not in data['missing_clauses']
    row = data['clause_results'][-1]
    assert row['topic'] == topic and row['final_risk_level'] == 'high'
    assert 'online_terms' not in row['ml_signals'] and row['unfair_score'] < .296
    finding, = data['data']['findings']
    assert finding['references'] == [str(sections)]
    for phrase in (['no cap', 'Set-off', 'employer-initiated', '36-month'] if text == COST else ['personal work']):
        assert phrase in finding['message']


@pytest.mark.parametrize('kind,text', RISK)
def test_reworded(kind, text):
    report = review(text)
    assert report['risk_level'] == 'high'
    assert report['findings'][0]['kind'] == kind
    assert _run_v2(text, None).clause_results[0].final_risk_level == 'high'


@pytest.mark.parametrize('text', FAIR)
def test_fair_terms(text):
    result = _run_v2(text, None)
    assert result.risk_level != 'high'
    assert result.high_risk_clauses == 0
    assert not result.data['findings']


def test_unclassified_is_not_low_or_flagged_and_coverage_does_not_force_medium():
    result = _run_v2('Your role is analyst.', None)
    row, = result.clause_results
    assert row.topic == 'Unclassified' and row.final_risk_level == 'needs_review'
    assert result.needs_review_clauses == 1
    assert result.low_risk_clauses == result.risky_clauses == result.risk_score == 0
    assert len(result.missing_clauses) >= 3


def test_section_reference_and_wrapping():
    text = '1. Benefits\nWe offer paid leave. ' + COST.replace('in full', 'in\nfull') + '\n2. IP\n' + IP
    result = _run_v2(text, None)
    assert result.high_risk_clauses == 2
    assert [f['references'] for f in result.data['findings']] == [['1'], ['2']]
    assert 'in\nfull' in result.clause_results[0].clause_text


def test_qualified_recovery_does_not_invent_risks():
    capped = review('The company will recover all training costs if employment ends for any reason during the first three years, subject to a cap of INR 2000.')['findings'][0]
    assert capped['level'] == 'medium' and 'no cap' not in capped['message']
    limited = review('All training costs are recoverable if your employment ends for any reason within 36 months, except for employer-initiated termination.')['findings'][0]
    assert 'employer-initiated' not in limited['message']
    no_deduction = review('If you leave within 36 months, training costs are recoverable in full. No salary deductions may be made.')['findings'][0]
    assert 'Set-off' not in no_deduction['message']


def test_repayment_referring_to_adjacent_funding():
    source = 'The firm pays for your training.'
    obligation = 'If we terminate your employment for any reason in the next three years, you must repay the entire amount.'
    result = _run_v2('1. ' + source + '\n2. ' + obligation, None)
    assert result.high_risk_clauses == 1
    assert result.clause_results[1].final_risk_level == 'high'
    assert result.data['findings'][0]['references'] == ['1', '2']
    assert review(source + ' ' + obligation)['findings'][0]['references'] == ['1']
    for competing in ['a loan', 'a signing bonus']:
        ambiguous = source.replace('training', 'training and ' + competing)
        assert not review(ambiguous + '\n' + obligation)['findings']
    assert not review(source + '\nYou receive a relocation allowance.\n' + obligation)['findings']
