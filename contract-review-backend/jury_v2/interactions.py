"""Conservative English pattern checks. All references point into the supplied document."""
from calendar import monthrange
from datetime import datetime
from decimal import Decimal
import re

NUMBER = r'(\d{1,3}(?:,\d{3}){1,3}|\d{1,12})(?:\.(\d{1,4}))?'
DATE = r'(\d{1,2} [A-Za-z]+ \d{4})'


def amount(match):
    return Decimal(match[1].replace(',', '') + '.' + (match[2] or '0'))


def money(value):
    return f'{value:,.4f}'.rstrip('0').rstrip('.')


def months(text):
    terms = set()
    for start, end in re.findall(r'from ' + DATE + r' (?:through|to) ' + DATE, text, re.I):
        try:
            a, b = [datetime.strptime(d, '%d %B %Y') for d in (start, end)]
        except ValueError:
            return None
        if a.day != 1 or b.day != monthrange(b.year, b.month)[1]:
            return None
        terms.add(12 * (b.year - a.year) + b.month - a.month + 1)
    for n in re.findall(r'\bterm (?:of|is) (\d{1,3}) months?\b', text, re.I):
        terms.add(int(n))
    return terms.pop() if len(terms) == 1 and min(terms) > 0 else None


def finding(kind, level, refs, message, action, **details):
    return dict(kind=kind, level=level, references=list(dict.fromkeys(refs)),
                message=message, action=action, **details)


def archive_check(parts, text):
    patterns = {
        'capacity': r'(?:subscription|plan) includes ' + NUMBER + r' GB\b',
        'size': r'fixed archive of ' + NUMBER + r' GB\b',
        'price': r'additional capacity (?:is priced at|costs) INR ' + NUMBER + r' per GB per month',
        'copies': r'each (?:stored )?copy counts separately',
        'meter': r'every hour[^.]{1,180}across all workspaces assigned to the customer',
        'peak': r'(?:highest|maximum) (?:single )?hourly reading[^.]{0,140}(?:every|each) month',
        'overage': r'apply the additional capacity rate[^.]{0,180}exceeds the included capacity',
        'export': r'(?:will|shall) create a (?:complete|full)(?:, uncompressed)? copy of the archive in a transfer workspace',
        'assignment': r'transfer workspace is assigned to (?:the )?(customer|provider)\b',
        'duration': r'(?:available|held)[^.]{0,80}from (\d\d?):(\d\d) (?:until|to) (\d\d?):(\d\d)',
        'primary': r'maintain the full archive in the primary workspace throughout the term',
        'term': r'\b(?:term (?:of|is) \d{1,3} months?|from ' + DATE + r' (?:through|to) ' + DATE + r')',
    }
    hits = {}
    refs = []
    for name, pat in patterns.items():
        matches = [(ref, m) for ref, part in parts for m in re.finditer(pat, part, re.I)]
        if len(matches) == 1:
            ref, hits[name] = matches[0]
            refs.append(ref)
    if not {'peak', 'export'} <= hits.keys():
        return None
    if re.search(r'(?:transfer workspace|export cop(?:y|ies))[^.]{0,90}(?:excluded|not counted|does not count|not billable)', text, re.I):
        return None
    if 'assignment' in hits and hits['assignment'][1].lower() == 'provider' and 'meter' in hits:
        return None
    action = 'Confirm the billable workspaces and exclude temporary export copies in writing.'
    term = months(text)
    unknown = finding('capacity_review', 'medium', refs,
                      'Peak billing and an export copy may interact. The amount is uncertain.', action)
    if len(hits) != len(patterns) or not term:
        return unknown
    if re.search(r'\b(?:after expiry|after expiration|following expiry|outside the term)\b', hits['export'].string, re.I):
        return unknown
    h1, m1, h2, m2 = map(int, hits['duration'].groups())
    if max(h1, h2) > 23 or max(m1, m2) > 59 or (h2-h1)*60 + m2-m1 < 60:
        return unknown
    size, included, rate = (amount(hits[k]) for k in ('size', 'capacity', 'price'))
    # Isolate only the incremental fee caused by a duplicate, even if the primary exceeds plan.
    extra_gb = max(2*size - included, 0) - max(size - included, 0)
    delta = extra_gb * rate * term
    if delta <= 0:
        return None
    calculation = dict(peak_gb=str(2*size), included_gb=str(included), extra_gb=str(extra_gb),
                       inr_per_gb_month=str(rate), months=term, additional_inr=str(delta),
                       assumptions=['Both complete copies overlap on a metered hour during the term.',
                                    'The primary workspace is billed to the customer.',
                                    'The full term is served without credits or early termination.'])
    message = (f'An export copy could add INR {money(delta)} before tax. '
               f'The hourly peak of {money(2*size)} GB applies to all {term} months. '
               f'{money(extra_gb)} additional GB × INR {money(rate)} × {term} months.')
    base = re.findall(r'subscription fee is INR ' + NUMBER + r' per month', text, re.I)
    if len(base) == 1 and size <= included:
        whole, fraction = base[0]
        total = Decimal(whole.replace(',', '') + '.' + (fraction or '0')) * term + delta
        calculation['estimated_total_inr'] = str(total)
        message += f' Estimated total with subscription is INR {money(total)}.'
    refs = [ref for ref, _ in parts if ref in refs]
    return finding('peak_capacity', 'high', refs, message, action, calculation=calculation)


# Only link a deadline and a lockout when both can be traced to the
# same channel. An alternative delivery route or a paused clock matters.
CHANNELS = {
    'inbox': r'(?:staff|work|corporate|company|employee|internal) (?:e-?mail|inbox|mailbox)',
    'portal': r'(?:employee|staff|hr|company|work|internal) (?:portal|intranet)',
}


def notice_lockout(parts):
    normalized = [(ref, body.lower()) for ref, body in parts]
    for channel in CHANNELS.values():
        notices, blocks, deadlines = [], [], []
        for ref, body in normalized:
            if re.search(channel, body):
                if (re.search(r'\b(?:notices?|warnings?|communications?|messages?)\b', body)
                        and re.search(r'(?:deemed|considered|treated as|counts? as) (?:duly )?(?:delivered|received|served|service)', body)
                        and not re.search(r'\b(?:not|never) (?:be )?(?:deemed|considered|treated)', body)):
                    notices.append(ref)
                if (re.search(r'\b(?:suspension|suspended|termination|dismissal|departure|exit|leave)\b', body)
                        and re.search(r'\b(?:access .{0,75}(?:ends?|stops?|ceases?|revoked|removed|blocked)|'
                                      r'disabled|deactivated|inaccessible|locked out|cut off|lose access)\b', body)
                        and not re.search(r'\b(?:not|never) (?:be )?(?:disabled|revoked|blocked|removed|deactivated)', body)):
                    blocks.append(ref)
            if (re.search(r'\b(?:dispute|appeal|object|contest|challenge|respond|objection)\w*\b', body)
                    and re.search(r'\b(?:\d{1,3}|one|two|three|five|seven) (?:business |calendar )?(?:hours?|days?)\b', body)
                    and re.search(r'\b(?:from|after|of|following|upon) (?:the |deemed )?(?:delivery|service|posting|notice|receipt)\b', body)):
                deadlines.append(ref)
        if not (len(notices) == len(blocks) == len(deadlines) == 1):
            continue
        refs = list(dict.fromkeys(notices + blocks + deadlines))
        context = ' '.join(body for ref, body in normalized if ref in refs or
                           re.search(r'notice|deadline|appeal|dispute|objection', body))
        if re.search(r'(?:also|alternatively|instead|copy).{0,60}(?:personal (?:email|e-mail|address)|registered post)|'
                     r'(?:clock|period|deadline).{0,40}(?:paused|suspended until|tolled|starts only)|'
                     r'(?:actual|confirmed) receipt|until access is restored', context):
            continue
        yield finding('inaccessible_notice', 'high', refs,
                      'A response deadline may run while access to the designated notice channel is blocked.',
                      'Require an accessible second channel and start the deadline on confirmed receipt.')
        return


def check(clauses):
    parts = [(ref, ' '.join(body.split())) for ref, body in clauses]
    text = '\n'.join(body for _, body in parts)
    yield from notice_lockout(parts)
    archive = archive_check(parts, text)
    if archive:
        yield archive
    patterns = {
        'renewal': r'\b(?:automatically renews?|renews? automatically|shall automatically renew)\b',
        'deadline': r'(?:non[- ]?renewal|cancellation|opt[- ]?out) notice (?:must be (?:received|given|sent)|is due) (?:at least )?(\d{1,4}) days before (?:expiry|expiration|renewal)',
        'price': r'(?:price|fee) (?:increase|change)s? (?:will be|are|shall be) (?:announced|disclosed|notified) (?:only )?(\d{1,4}) days before (?:expiry|expiration|renewal)',
        'portal': r'(?:only|sole) (?:cancellation|non[- ]?renewal) (?:portal|channel) opens (?:only )?(\d{1,4}) days before (?:expiry|expiration|renewal)',
        'cap': r'\b(?:aggregate |total )?liability (?:for damages )?(?:is limited to|shall be limited to|shall not exceed|is capped at)\b',
        'exception': r'\b(?:this |the )?(?:liability )?(?:cap|limit|limitation) (?:does not apply to|excludes|shall not apply to) ([^.\n]{3,150})',
    }
    hits = {}
    for k, pat in patterns.items():
        matches = [(ref, m) for ref, part in parts for m in re.finditer(pat, part, re.I)
                   if not re.search(r'\b(?:not|never)\s*$', part[max(0, m.start()-10):m.start()], re.I)]
        if len(matches) == 1:
            hits[k] = matches[0]
    # Explicit references back to a unique ceiling, including short exceptions
    # where the subject appears before the pointer to the limit.
    if 'cap' in hits and 'exception' not in hits:
        cap_ref = hits['cap'][0]
        start = next(i for i, (ref, _) in enumerate(parts) if ref == cap_ref)
        outside = (r'\b(?:nothing (?:in (?:this|the) agreement |herein )?(?:shall )?(?:limits?|restricts?) liability for '
                   r'|(?:the |these )?(?:foregoing |above )?(?:limits|limitations|caps) (?:shall |do )?not apply to )'
                   r'([^.\n]{3,150})|(?:^|[.]\s+)(?:\d+[.)]?\s+)?([a-z][a-z -]{2,80}?) '
                   r'(?:falls?|stands?|remains?|sits?) outside (?:that|this|the above) (?:ceiling|limit|cap)\b')
        for ref, text in parts[start+1:start+7]:
            match = re.search(outside, text, re.I)
            if match and not re.search(r'\b(?:never|not|no)\b', match[2] or '', re.I):
                yield finding('cap_exception', 'medium', [cap_ref, ref],
                              f'Check what sits outside the stated liability limit ({match[1] or match[2]}).',
                              'Check for a separate ceiling and confirm the scope of this exception.')
    if 'cap' in hits and 'exception' in hits:
        ref, exc = hits['exception']
        yield finding('cap_exception', 'medium', [hits['cap'][0], ref],
                      f'Check what sits outside the stated liability limit ({exc[1]}).',
                      'Confirm which obligations remain uncapped and consider a separate ceiling.')
    if 'renewal' in hits and 'deadline' in hits:
        dref, due = hits['deadline']
        for key, label in [('portal', 'The only cancellation channel opens'),
                           ('price', 'New pricing is announced')]:
            if key not in hits:
                continue
            ref, event = hits[key]
            gap = int(due[1]) - int(event[1])
            if gap > 0:
                yield finding('renewal_' + key, 'high', [hits['renewal'][0], dref, ref],
                              f'{label} {gap} days after the opt-out deadline. '
                              f'The deadline is {due[1]} days before renewal and the event is {event[1]} days before.',
                              'Request a cancellation window after pricing is available and the channel is open.')
