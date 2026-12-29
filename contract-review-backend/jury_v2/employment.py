"""English employment indicators. These are review triggers, not legal conclusions."""
import re

from .interactions import finding

EXIT = re.compile(
    r'\b(?:employment (?:ends?|ceases?|terminates?|is terminated|comes to an end)|'
    r'(?:end|cessation|termination) of (?:your |the )?employment|termination|separation|'
    r'dismissal|resignation|(?:you|employee) (?:leaves?|resigns?|departs?|are dismissed)|'
    r'(?:ends?|terminates?) (?:your |the )?employment|\b(?:company|employer|we) (?:terminates?|dismiss(?:es)?) (?:you|the employee))\b')
TRAINING = re.compile(r'\b(?:training|learning|courses?|certification|tuition|education|'
                      r'professional development|upskilling|onboarding)\b')
COST = re.compile(r'\b(?:costs?|fees?|expenses?|expenditure|charges?|tuition|outlay)\b')
RECOVERY = re.compile(r'\b(?:recover(?:able|ed|y)?|repay(?:able|ment)?|repaid|'
                      r'reimburs(?:e|ed|ement)|refund(?:ed)?|pay back|claw[ -]?back|recoup(?:ed)?)\b')
SETOFF = re.compile(r'\b(?:adjust(?:ed|ment)?|deduct(?:ed|ions?)?|set[ -]?off|offset|withhold|withheld|taken from)'
                    r'\b.{0,90}?\b(?:dues|salary|pay|wages|payroll|settlement|amounts? owed)\b')
NO_RECOVERY = re.compile(
    r'\b(?:not|never|cannot|no|waiv(?:e|es|ed)|exempt)\b.{0,45}\b'
    r'(?:recover\w*|repay\w*|repaid|deduct\w*|reimburse\w*|refund(?:ed)?|pay back|offset|set[ -]?off)\b|'
    r'\b(?:recover\w*|repay\w*|deduct\w*|expenses?|fees?|costs?)\b.{0,25}'
    r'\b(?:waived|prohibited|forbidden|not (?:required|permitted|allowed))\b|'
    r'\b(?:reimburse|repay|refund) (?:you|the employee)\b|'
    r'\b(?:reimburse|repay|refund|repaid|refunded|reimbursed)\b.{0,65}\bto (?:you|the employee)\b|'
    r'\b(?:you|employee) (?:will|shall) be reimbursed\b')
WINDOW = re.compile(r'\b(\d{1,3}|one|two|three|four|five|twelve|eighteen|twenty-four|thirty|thirty-six|forty-eight)[ -]+(months?|years?)\b')
NUMBERS = {'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'twelve': 12,
           'eighteen': 18, 'twenty-four': 24, 'thirty': 30, 'thirty-six': 36, 'forty-eight': 48}

WORK = re.compile(r'\b(?:ip|intellectual property|work(?:s| product)?|inventions?|ideas?|designs?|'
                  r'creations?|projects?|software|copyrights?|artwork|prototypes?|compositions?|creative works?|conceive\w*|creat(?:e|ed)|develop\w*|(?:anything|everything) you (?:make|build|write))\b')
OWNER = r'(?:the |our |your )?(?:company|employer|firm|organisation|organization|us)'
TRANSFER = re.compile(
    rf'\b(?:(?:{OWNER}|we) (?:shall |will )?(?:owns?|acquires?|retains? (?:ownership of|title to)|holds? title to)|'
    rf'(?:belongs? (?:solely |exclusively )?to|vests? in|property of|owned (?:exclusively |solely )?by|assign\w* .{{0,80}}?to) {OWNER}|'
    rf'assigns? to {OWNER})\b')
BROAD = re.compile(
    r'\b(?:unrelated|not related|not connected|whether or not (?:it |they )?(?:relat\w*|connected|'
    r'during working hours)|regardless of (?:its |their |any )?(?:connection|relevance|relation\w*)|'
    r'personal (?:work|projects?|inventions?)|(?:side|hobby) projects?|(?:your |their )?own time|'
    r'outside (?:of )?(?:normal |regular )?(?:working |work |office )?hours|off[ -]duty|at any hour)\b')
LIMITED_IP = re.compile(
    r'\b(?:within the scope of (?:your |their )?(?:employment|duties)|(?:in the course of|as part of) (?:your |assigned )?duties|'
    r'not (?:the )?(?:sole (?:and exclusive )?)?property of|not (?:be )?owned by|'
    r'only (?:if|when|to the extent)|except(?: for)?|excluding|excludes?|does not (?:own|include|cover|apply)|'
    r'(?:do|shall|will|are|is) not (?:own|belong|assign|vest|be assigned|owned)|'
    r'(?:you|employee) (?:retains?|keeps?|owns?)|remains? (?:yours|the property of the employee))\b')


# Only bridge an adjacent payment statement when the repayment points back
# to that expense and there is no competing financial subject.
FUNDING = re.compile(r'\b(?:we|company|employer|firm) (?:will |shall )?(?:pays? for|funds?|covers?|finances?)\b')
BACK_REFERENCE = re.compile(r'\b(?:these|those|such|this|that|the entire|the full) (?:amount|sum|costs?|fees?|expenses?)\b')
COMPETING = re.compile(r'\b(?:bonuses|bonus|advance|loan|relocation|allowance|equipment|deposit|grant|stipend)\b')


def training_finding(refs, sentence, before, after):
    if NO_RECOVERY.search(sentence) or not (RECOVERY.search(sentence) or SETOFF.search(sentence)):
        return
    # A neighbouring salary or benefit period is not a repayment period.
    related = [s for s in (before, after) if RECOVERY.search(s) or SETOFF.search(s) or
               re.search(r'\b(?:cap of|capped at|this applies|prorated|pro rata)\b', s)]
    context = ' '.join([sentence, *related])
    if not EXIT.search(context):
        return
    full = re.search(r'\b(?:entire|full|all|every|100 percent|uncapped|without limit)\b|100%', sentence)
    limited = re.search(r'\b(?:capped at|cap of|limited to|up to|not exceed|maximum|pro[ -]?rat\w*|'
                        r'reduces? monthly|declining|sliding scale)\b', context)
    broad = re.search(r'\b(?:any (?:reason|cause)|regardless of (?:the )?(?:cause|reason)|'
                      r'including (?:dismissal|termination)|without cause|involuntary|'
                      r'(?:employer|company|we) (?:terminates?|dismiss(?:es)?|ends?))\b', context)
    if re.search(r'\b(?:except|excluding|other than|unless)\b.{0,45}\b(?:termination|dismissal|layoff|redundancy)\b', context):
        broad = False
    deduction = (SETOFF.search(context) or re.search(
        r'\b(?:recover|recoup)\b.{0,75}\bfrom (?:your |the |final )*(?:salary|pay|wages|dues)\b', context)) and not re.search(
        r'\b(?:not|no|never|cannot)\b.{0,30}\b(?:deduct\w*|offset|set[ -]?off|adjust\w*)\b', context)
    window = WINDOW.search(context)
    months = 0
    if window:
        n, unit = window.groups()
        months = (int(n) if n.isdigit() else NUMBERS[n]) * (12 if unit.startswith('year') else 1)
    # A two-year window triggers review. High requires compounding exposure.
    if not (broad or deduction or months >= 24):
        return
    reasons = ['Training costs may be recovered when employment ends.']
    if full and not limited:
        reasons.append('Full recovery is possible with no cap stated here.')
    if deduction:
        reasons.append('Set-off against dues could reduce final pay.')
    if broad:
        reasons.append('The trigger may include employer-initiated termination.')
    if months >= 24:
        reasons.append(f'The {months}-month repayment window may discourage leaving.')
    high = (full and not limited) or (broad and deduction)
    return finding('training_recovery', 'high' if high else 'medium', refs, ' '.join(reasons),
                   'Check the policy for a cap, prorating, limits on deductions and an exemption for involuntary exits.')


CITATION = re.compile(r'\b(?:section|clause|paragraph)\s+(\d{1,4}(?:\.\d{1,4}){0,4})\b')


def screen(body, ref, previous=None, sources=None):
    """Use nearby context for qualifications and cite any linked funding section."""
    text = ' '.join(body.lower().split())
    sentences = re.split(r'(?<=[.!?]) +', re.sub(r'^(?:section )?\d+(?:\.\d+)*[.):-]? +', '', text))
    topic = None
    results = {}
    for i, sentence in enumerate(sentences):
        before = sentences[i-1][-180:] if i else ''
        after = sentences[i+1][:180] if i+1 < len(sentences) else ''
        refs = [ref]
        direct = TRAINING.search(sentence) and COST.search(sentence)
        linked = False
        if not direct and BACK_REFERENCE.search(sentence) and RECOVERY.search(sentence):
            citations = CITATION.findall(sentence)
            source = before
            if citations:
                # Never borrow from the adjacent clause if a named source is missing.
                if len(citations) != 1 or not sources or citations[0] not in sources:
                    continue
                target = citations[0]
                source = sources[target]
                refs.insert(0, target)
            elif not source and previous:
                source = ' '.join(previous[1][-240:].lower().split())
                source = re.split(r'(?<=[.!?]) +', source)[-1]
                refs.insert(0, previous[0])
            linked = (TRAINING.search(source) and FUNDING.search(source)
                      and not COMPETING.search(source + ' ' + sentence))
        if direct or linked:
            result = training_finding(refs, sentence, before, after)
            if result and (result['kind'] not in results or result['level'] == 'high'):
                results[result['kind']] = result
                topic = 'Termination'
        if WORK.search(sentence) and TRANSFER.search(sentence):
            topic = 'IP ownership'
            extends = re.match(r'(?:this|that|it|these rights) (?:includes?|covers?|extends? to)\b', after)
            if (BROAD.search(sentence) or (extends and BROAD.search(after))) and not (
                    LIMITED_IP.search(sentence) or (BROAD.search(after) and LIMITED_IP.search(after))):
                results['broad_ip'] = finding(
                    'broad_ip', 'high', [ref],
                    'The company may claim ownership of unrelated personal work or off-hours creations.',
                    'Limit assignment to work within assigned duties and explicitly exclude personal and pre-existing projects.')
    return topic, list(results.values())
