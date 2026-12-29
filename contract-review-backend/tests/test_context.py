"""Regression cases. New evaluation inputs live outside these tests."""
from pathlib import Path

import pytest

from jury_v2.inference import predict, review
from routes.contract_review import _run_v2

ROOT = Path(__file__).resolve().parents[2] / 'contract-review-samples/benchmark-213'


@pytest.mark.parametrize('name,kind,ref', [
    ('02-Dune', 'equipment_cost', '4'), ('05-Mica', 'forced_transfer', '3'),
    ('06-Spruce', 'timekeeping', '3'), ('10-Baytree', 'data_loss', '4'),
    ('14-Sage', 'pay_if_paid', '2'), ('19-Alder', 'default', '2'),
])
def test_previous_misses(name, kind, ref):
    result = _run_v2((ROOT / (name + '.txt')).read_text(), None)
    hits = [f for f in result.data['findings'] if f['kind'] == kind]
    assert len(hits) == 1 and hits[0]['references'][-1] == ref
    assert hits[0]['level'] == 'high'
    if kind == 'forced_transfer':
        assert hits[0]['references'] == ['2', '3']


@pytest.mark.parametrize('name', ['07-Brook', '08-Amber'])
def test_previous_false_alarms(name):
    result = _run_v2((ROOT / (name + '.txt')).read_text(), None)
    assert result.risky_clauses == 0
    assert not any(row.ml_signals for row in result.clause_results)


def test_context_changes_model_output_without_rules():
    cap = ('1', 'The total liability of either party shall not exceed the fees paid under this agreement.')
    exception = ('4', 'Nothing in this agreement limits liability for breach of confidentiality.')
    assert not predict([exception])[0]['ml_references']
    result = predict([cap, ('3','Reports are monthly.'), exception])[-1]
    assert result['ml_references'] == ['1', '4']
    assert 'liability_context' in result['ml_signals']
    assert not predict([cap, ('4','Neither party shall be liable for consequential damages.')])[-1]['ml_references']


@pytest.mark.parametrize('a,b,kind', [
    ('The service ends on cancellation.', 'At that point all data is erased immediately.', 'data_loss'),
    ('We collect funds from the end customer.', 'Your fee is payable only after that collection.', 'pay_if_paid'),
    ('You can be relocated to another city.', 'Refusal of the move will count as job abandonment.', 'forced_transfer'),
])
def test_linked_references(a, b, kind):
    findings = review('1. '+a+'\n2. Support is available.\n3. '+b)['findings']
    assert any(f['kind'] == kind and f['references'] == ['1', '3'] for f in findings)


@pytest.mark.parametrize('text', [
    'The employer will pay for replacement tools even when you are not responsible.',
    'No loss of wages is permitted for a missing timecard.',
    'On expiry, data can be deleted only after successful export.',
    'Supplier payment is not contingent on the end client paying.',
    'The bank cannot declare default solely on the basis of its opinion.',
    'The customer pays only upon receipt of the invoice.',
])
def test_control(text):
    assert not review(text)['findings']


@pytest.mark.parametrize('text,kind', [
    ('You must cover the price of tools with a factory defect.', 'equipment_cost'),
    ('A rejected badge swipe cancels shift pay.', 'timekeeping'),
    ('A payroll recording error is charged to your leave balance.', 'timekeeping'),
    ('You will not pay for equipment with a factory defect.', None),
    ('A missing swipe cannot cancel wages for time worked.', None),
    ('An attendance error will never be charged to the holiday balance.', None),
])
def test_cost_and_attendance(text, kind):
    matches = [f['kind'] for f in review(text)['findings']]
    assert matches == ([kind] if kind else [])


def test_context_has_one_cited_finding():
    text = ('1. The total liability of either party shall not exceed the fees paid under this agreement.\n'
            '2. Nothing in this agreement limits liability for breach of confidentiality.')
    assert [f['references'] for f in review(text)['findings']] == [['1', '2']]

def test_distant_exception_has_no_model_link():
    cap = ('1', 'Aggregate liability shall not exceed the fees paid for the services.')
    gap = [(str(n), 'A statement is issued each month.') for n in range(2, 8)]
    last = ('8', 'Nothing in this agreement limits liability for breach of confidentiality.')
    assert '1' not in predict([cap, *gap, last])[-1]['ml_references']


@pytest.mark.parametrize('body,expected', [
    ('Repair expenses fall outside that ceiling.', True),
    ('No repair expenses fall outside that ceiling.', False),
    ('Expenses remain within that limit.', False),
])
def test_indirect_exception(body, expected):
    text = '1. Total liability shall be limited to fees paid.\n2. ' + body
    assert any(f['kind'] == 'cap_exception' for f in review(text)['findings']) == expected
