"""Check individual conditions together with their immediate consequences."""
import re
from .interactions import finding

CHECKS = (
    ('data_loss', 'Data return',
     r'\b(?:files?|records?|data|content|backups?)\b',
     r'\b(?:deleted?|erased?|purged?|destroyed?|removed?)\b',
     r'\b(?:expir\w*|cancellation|end of (?:the )?(?:service|term)|termination|closes?|terminates?)\b',
     r'\b(?:immediately|instantly|permanently|without (?:an? )?(?:backup|export|download|opportunity)|no (?:time|export|download|opportunity))\b',
     r'\b(?:not|never) (?:be )?(?:deleted|erased|purged|destroyed)|after (?:a )?\d+ days?|'
     r'\b(?:can|may) (?:first )?(?:export|download)|after (?:successful )?(?:export|download)|only (?:at|on) (?:your|customer)',
     'Records could be lost at exit before you can retrieve a copy.',
     'Require a usable export window, a verified download and a deletion date.'),
    ('pay_if_paid', 'Payment dependency',
     r'\b(?:payment|paid|payable|fees?|invoices?)\b',
     r'\b(?:depend\w*|contingent|conditional|only (?:if|once|when|after|upon)|unless|until|condition precedent)\b',
     r'\b(?:end[- ]?customer|customer|client|owner|principal|upstream|third party)\b',
     r'\b(?:collect\w*|receiv\w*|remit\w*|pays?|has paid|settles?|funds? arrive|receipt)\b',
     r'not (?:dependent|contingent|conditional)|upon receipt of (?:your |the )?invoice|receipt of (?:a |an )?(?:valid )?invoice|regardless of|irrespective of|no later than|in any (?:case|event) within|'
     r'unconditional|not depend|independent of|does not affect',
     'Your payment may depend on collection from a third party.',
     'Request a firm payment date even if the customer pays late or defaults.'),
    ('default', 'Default',
     r'\b(?:lender|bank|creditor|financier)\b',
     r'\b(?:default|accelerat\w*|call (?:in )?the loan|demand (?:immediate )?repayment)\b',
     r'\b(?:believ\w*|considers?|opinion|judg[e]?ment|feels?|discretion|deems?|percei\w*)\b',
     r'\b(?:sole\w*|might|likely|future|insecure|ability to (?:pay|repay)|prospects|in jeopardy|financial condition)\b',
     r'not (?:solely|declare|accelerate)|cannot|may not|shall not|only (?:if|after)|objective evidence|court order',
     'The lender may call a default based on its own assessment of future trouble.',
     'Ask for objective triggers, written reasons and time to remedy a breach.'),
)


def commercial_findings(clauses):
    seen = set()
    for topic, match in linked_conditions(clauses):
        seen.add((match['kind'], match['references'][-1]))
        yield topic, match
    for ref, text in clauses:
        sentences = re.split(r'(?<=[.!?])\s+', ' '.join(text.lower().split()))
        for kind, topic, *patterns, exclude, message, action in CHECKS:
            if (kind, ref) not in seen and any(all(re.search(pattern, s) for pattern in patterns) and not re.search(exclude, s)
                   for s in sentences):
                yield topic, finding(kind, 'high', [ref], message, action)


def linked_conditions(clauses):
    """Resolve a consequence referring back to a specific event, not just adjacency."""
    parts = [(ref, ' '.join(body.lower().split())) for ref, body in clauses]
    for i, (ref, body) in enumerate(parts):
        for kind, topic, source, pointer, consequence, exceptions, message, action in LINKS:
            if not re.search(pointer, body) or not re.search(consequence, body):
                continue
            # A single possible antecedent is required. Ambiguous references abstain.
            hits = [(r, s) for r, s in parts[max(0, i-4):i] if re.search(source, s)]
            if len(hits) != 1 or re.search(exceptions, hits[0][1] + ' ' + body):
                continue
            yield topic, finding(kind, 'high', [hits[0][0], ref], message, action)


LINKS = (
    ('forced_transfer', 'Location and exit',
     r'(?:transfer|relocat\w*|reassign\w*|move|post\w*).{0,70}(?:office|location|abroad|site|branch|depot|region|city|country|workplace)',
     r'(?:declin\w*|refus\w*|failure|fail\w* to|do not report).{0,55}(?:move|posting|assignment|transfer|report|site|office|location|relocat\w*|depot)',
     r'abandon\w*|resignation|voluntary (?:departure|exit)|deemed to have resigned',
     r'will not|cannot|never|not (?:be )?(?:considered|treated|deemed|regarded|count)|without penalty|optional',
     'Refusing the location change may be recorded as resignation or job abandonment.',
     'Request consent rights and a written exit process if relocation is impractical.'),
    ('data_loss', 'Data return',
     r'(?:access|account|subscription|service).{0,50}(?:expir\w*|terminat\w*|clos\w*|deactivat\w*|ends?)',
     r'at that (?:point|time)|upon (?:such |that )?(?:closure|expiry|deactivation|termination)|once (?:closed|disabled)|thereupon|at the same time',
     r'(?:files|records|content|data|backups).{0,65}(?:destroy\w*|purge\w*|eras\w*|delet\w*).{0,55}(?:immediately|permanently|without|no export)|'
     r'(?:immediate\w*|permanent\w*).{0,25}(?:purge|delete|erase|destroy).{0,55}(?:files|data|records|content)',
     r'not (?:be )?(?:deleted|erased|purged)|after (?:export|download)|export window of|days to (?:export|download)',
     'An account closure may trigger deletion before files can be exported.',
     'Ask for a retrieval period and a verified export before deletion.'),
    ('pay_if_paid', 'Payment dependency',
     r'(?:collect\w*|recei\w*|payment).{0,55}(?:end customer|end client|upstream|principal|customer|client)',
     r'(?:that|such|this) (?:collection|payment|receipt|remittance|event)',
     r'(?:only (?:after|upon|when)|condition precedent|contingent|not (?:due|payable) until|dependent on)',
     r'not contingent|not dependent|no later than|in any event|regardless of|does not depend|not a condition',
     'Payment to you may depend on an upstream receipt described elsewhere.',
     'Request a fixed outside due date regardless of upstream collection.'),
)
