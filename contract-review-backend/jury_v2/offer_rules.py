'''Curated English offer-letter screening rules. No training data or model weights.

Conditions match one sentence or a directly linked relocation statement. Optional supporting context may
supply a second citation, never a missing trigger. High means inspect before
accepting, not a conclusion about enforceability.
'''
from dataclasses import dataclass
import re

from .interactions import finding


@dataclass(frozen=True)
class Rule:
    kind: str
    topic: str
    signals: tuple
    exclude: str
    message: str
    action: str
    support: str = ''
    level: str = 'high'
    followup: str = ''


AWARD = r'(?:joining|sign[ -]?on|signing|retention|relocation|welcome) (?:bonus|award|payment|allowance|incentive)'
DRAW = r'(?:commission |recoverable )?draws?'
MOVE = r'(?:transfers?|postings?|relocation|relocate|reassignment)'
PAST_WORK = r'(?:pre[ -]?existing|previous|prior|background|pre[ -]?employment) (?:ip|works?|designs?|inventions?|projects?|creations?|software|intellectual property)'
NOTICE = r'(?:serving|under|on|working|serve|given|received) (?:a |your |their )?notice|notice period'
EXIT = r'(?:termination|dismiss\w*|redundan\w*|layoff|laid off|separation|departure|employment (?:ends?|ceases?)|leave|resign\w*)'

RULES = (
    Rule('earned_pay_forfeiture', 'Earned compensation', (
        r'(?:earned|accrued|vested|approved) (?:sales )?(?:commissions?|bonuses|bonus|incentives?|awards?)',
        r'forfeit\w*|lapse\w*|cancelled|lost|void|no longer payable|revoke\w*',
        NOTICE + r'|payment date|payout date|still employed|resignation',
    ), r'remain\w* payable|protected|without forfeiture|not (?:be )?lost',
        'Earned compensation may be lost because of notice or employment status on the payment date.',
        'Ask for earned amounts to survive notice and departure, with a written payment date.',
        r'(?:commissions?|incentives?|bonuses) (?:is earned|are earned|accrue\w*|vest\w*)'),
    Rule('draw_debt', 'Sales advances', (
        DRAW, r'shortfall|negative|deficit|unrecovered|unearned|outstanding',
        r'personal debt|personally (?:repay|settle|liable)|must (?:repay|settle|be repaid)|repayable by (?:you|the employee)|owe\w*|deduct\w*',
    ), r'written off|forgiven|waived|non[ -]?recourse|future commissions only',
        'A shortfall on a commission advance may become a debt payable from personal funds.',
        'Ask for recovery only from future commissions and cancellation of any balance at exit.',
        r'(?:draw|advance).{0,65}(?:commission|sales)|(?:commission|sales|monthly|recoverable).{0,65}draw'),
    Rule('gross_clawback', 'Bonus repayment', (
        AWARD, r'repay\w*|reimburse\w*|recover\w*|return\w*|refund\w*|claw[ -]?back',
        r'gross|pre[ -]?tax|including (?:any )?tax\w*|before tax', EXIT,
    ), r'(?:cancel\w*|waive\w*|remov\w*|ends?|releases?).{0,36}(?:obligation|requirement|repayment|clawback)|'
        r'no (?:obligation|requirement)|need not repay|net (?:amount|value|balance|sum) only|only (?:the )?net|employer (?:will|shall|must) reimburse',
        'The amount due on exit may include tax withheld from the original award.',
        'Compare the gross award with cash received. Ask for a net cap and clear tax adjustment terms.',
        AWARD + r'.{0,70}(?:paid|payable|payroll|inr|withhold\w*)'),
    Rule('rolling_bond', 'Training repayment', (
        r'training|courses?|certification|recertification|refresher\w*|workshop\w*',
        r'restarts?|resets?|renews?|begins? (?:anew|again)|start\w* (?:again|afresh)',
        r'repayment (?:period|window|term|clock)|service (?:bond|commitment)|bond (?:period|clock)|lock[ -]?in',
    ), r'once only|only once|cannot extend|fixed end date|overall maximum',
        'Further training may restart the service commitment and extend repayment exposure.',
        'Request a fixed final expiry date and exclude mandatory refreshers from any reset.'),
    Rule('prior_ip_default', 'IP ownership', (
        PAST_WORK, r'omitted|unlisted|not (?:listed|declared|disclosed|recorded|reported|specified)|undeclared|undisclosed|failure to list',
        r'(?:assigned|transferred|conveyed) to (?:the )?(?:company|firm|employer|us)|'
        r'belongs? to (?:the )?(?:company|firm|employer|us)|(?:company|employer|firm).{0,10}(?:property|owns?)',
    ), r'remain\w* yours|remain\w* with (?:you|the employee)|you retain|excluded|no transfer',
        'Leaving prior work off a disclosure list could transfer ownership to the employer.',
        'Reserve existing work regardless of listing and request time to correct omissions.',
        r'(?:list|declare|disclose|record).{0,65}' + PAST_WORK),
    Rule('equity_buyback', 'Equity', (
        r'vested (?:shares?|stock|equity|options?|units?)', r'repurchase\w*|buy[ -]?back|bought back|sell back|redeem\w*|acquire\w*',
        r'lower of|lesser of|nominal (?:price|value)|par value|at cost|original (?:purchase |subscription |issue )?(?:cost|price)|face value|'
        r'(?:one|1) (?:rupee|dollar|cent|penny) per (?:share|unit)|regardless of valuation',
    ), r'not (?:be )?(?:bought back|repurchased)|higher of|greater of|at least (?:the )?fair market|no less than (?:the )?market',
        'The employer may buy back vested equity for less than its market value.',
        'Check the pricing formula and ask for independent valuation and fair market value.'),
    Rule('exercise_deadline', 'Equity', (
        r'options?|stock rights', r'exercis\w*', EXIT + r'|last (?:working )?day|final (?:working )?day',
        r'expir\w*|lapse\w*|end\w*|by midnight|deadline|no later than|on or before',
        r'(?:on|by|at|of) (?:midnight (?:on )?)?(?:the |your )?(?:last day|last working day|final day|'
        r'termination|separation|dismissal|departure)|within (?:24 hours|one day|1 day)|immediately',
    ), r'extended (?:by|until)|no earlier than|at least \d+ days|does not expire',
        'The option exercise window may close as soon as employment ends.',
        'Request a post-exit exercise period starting when written notice and exercise instructions arrive.',
        followup=r'(?:unclaimed|unexercised|remaining) options?.{0,65}(?:revert|lapse|expire|forfeit)'),
    Rule('exit_veto', 'Termination', (
        r'resign\w*|notice of departure', r'accept\w*|approv\w*|consent',
        r'only (?:upon|after|when|if|once|with)|no effect unless|not effective until|subject to|conditional on',
        r'indefinit\w*|withheld|no deadline|need never|without (?:giving )?reasons?|sole discretion|no time limit',
    ), r'deemed accepted|automatically effective|cannot be withheld|must (?:reply|respond) within',
        'The employer could delay the effective date of resignation by withholding acceptance.',
        'Ask for notice to start on receipt and a definite last working day.'),
    Rule('forced_transfer', 'Location and exit', (
        MOVE + r'|new office abroad|new work location|new (?:site|depot|branch|office|location|base|station)', r'reject\w*|refus\w*|declin\w*|turning down|failure to (?:move|relocate|report)|(?:do not|fails? to) (?:report|move|relocate)',
        r'(?:treated|deemed|count\w*|considered|regarded|constitute\w*|record(?:ed)?|treated as|regard).{0,48}(?:abandon\w*|resign\w*|decision (?:by you )?to leave|voluntary (?:exit|departure))',
    ), r'without (?:any )?(?:penalty|consequence)|without affecting|no impact|not (?:be )?(?:treated|regarded|recorded|deemed)',
        'Declining a work location change may be treated as a voluntary resignation.',
        'Ask for a consent process, relocation expenses and ordinary exit terms if you cannot move.',
        r'(?:move|change).{0,40}(?:base|depot|location|office)|' + MOVE + r'.{0,85}(?:country|expense|cost|location|office|abroad)|(?:international|overseas) ' + MOVE),
    Rule('household_data', 'Household privacy', (
        r'(?:inspect|access|search|review|scan|copy|examine|audit)(?:s|ed|ing)?',
        r'(?:private|personal|cloud|shared|home) (?:cloud )?(?:backups?|drives?|accounts?|storage|files?|devices?|photos?)',
        r'household|family members?|spouse|relatives?|flatmates?|roommates?|cohabitants?',
    ), r'without (?:inspecting|accessing)|excluded|exempt|off limits|outside the scope|out of scope|'
       r'(?:not|never) (?:be )?(?:inspected|accessed|searched)|only (?:with|after) .{0,35}consent|'
       r'no (?:right of )?access|request access to their own|forbidden|prohibited',
        'The inspection right may reach private data belonging to other people in the household.',
        'Limit inspection to company records and exclude personal accounts, family devices and backups.'),
    Rule('equipment_cost', 'Equipment costs', (
        r'tools?|equipment|laptops?|devices?|uniforms?|machinery',
        r'pay (?:for|the)|purchase replacements?|buy replacements?|replace at (?:your|their) (?:own )?(?:cost|expense)|'
        r'(?:bear|cover|reimburse).{0,35}(?:cost|price)|deduct\w*',
        r'(?:even|whether|regardless|irrespective).{0,60}(?:responsib\w*|fault|negligence|wear|caused)|'
        r'ordinary wear|normal wear|without (?:proof of )?fault|no fault of|'
        r'(?:manufactur\w*|latent|factory|pre[ -]?existing) defects?|defect\w*.{0,25}(?:delivery|issue|receipt)|'
        r'(?:even|despite|regardless of).{0,35}(?:defect\w*|malfunction\w*)',
        r'you|employee|worker|wages?|payroll|salary',
    ), r'(?:company|employer|firm) (?:will |must |shall )?(?:pay|cover|bear|reimburse|purchase)|'
       r'(?:never|not|cannot|need not) (?:have to |be required to )?(?:pay|bear|cover|replace|deduct\w*)|'
       r'(?:except|excluding|excludes?) (?:for )?(?:defect\w*|normal wear|ordinary wear)|'
       r'only (?:if|for)|not (?:required|liable|responsible) (?:to|for)|no (?:charge|deduction)|at our (?:cost|expense)',
        'You may have to cover equipment costs even when you did not cause the damage.',
        'Exclude defects and ordinary wear. Require documented responsibility before deductions.'),
    Rule('timekeeping', 'Time records and wages', (
        r'time[ -]?(?:card|sheet|keeping|clock|entry)|attendance|clock (?:in|out)|punch|timesheet|(?:fingerprint |biometric |badge )?scans?|swipes?|payroll recording',
        r'miss\w*|absen\w*|incomplete|fail\w*|outage\w*|unrecorded|omitted|reject\w*|malfunction\w*|error',
        r'pay|wages?|salary|unpaid|earnings|(?:holiday|leave) balance',
        r'forfeit\w*|extinguish\w*|unpaid|(?:no|lose|without) pay|not (?:be )?paid|loss of|deduct\w*|lost|cancel\w*|void\w*|charged to|dock\w*',
    ), r'(?:cannot|never|not) (?:be )?(?:deduct\w*|cancel\w*|void\w*|charged|dock\w*|lost|reduce\w*)|'
       r'no (?:loss|deduction|forfeiture)|will not (?:lose|forfeit|affect)|without (?:loss|deduction)|'
       r'pay (?:is|remains) protected|can be corrected|after (?:manual )?verification',
        'A timekeeping failure could reduce pay or leave for time actually worked.',
        'Allow manual corrections and alternative evidence during outages.'),
    Rule('personal_wipe', 'Personal devices', (
        r'(?:personal|private|privately owned|own) (?:mobile |smart)?(?:phone|device|tablet|laptop|computer)s?',
        r'erase\w*|wipe\w*|delet\w*|factory reset', r'all (?:files|data|content|information)|private (?:files|photos|data)|factory reset|entire device',
    ), r'only (?:the )?(?:work|managed|corporate)|excluding (?:all )?(?:personal|private)|work profile only',
        'Device management may allow deletion of private files on a personally owned device.',
        'Request a company device or restrict removal to a separate work profile.'),
    Rule('pay_hold', 'Final pay', (
        r'(?:final|last|outstanding) (?:salary|pay|paycheck|wages|settlement|dues)',
        r'withhold\w*|withheld|held|retained|frozen|deferred|not be released',
        r'until|pending|subject to', r'handover|clearance|sign[ -]?off|customer|client|approval',
        r'indefinit\w*|no (?:time )?limit|no deadline|without (?:a )?deadline|as long as',
    ), r'no later than|in any event within|regardless of|without delay',
        'Final pay may be held for outside approval without a fixed release date.',
        'Ask for a payment deadline independent of customer or internal clearance.'),
    Rule('replica_rights', 'Voice and likeness', (
        r'synthetic|digital|artificial|ai[ -]?generated', r'voice|likeness|appearance|image',
        r'replicas?|clones?|simulat\w*|reproduc\w*|models?|recordings?', r'advertis\w*|commercial|marketing|promotion\w*',
        r'perpetu\w*|forever|indefinit\w*|after (?:employment|departure|termination|your employment)',
    ), r'per[ -]use consent|separate (?:written )?consent|expires? (?:at|on|after)|revocable by you',
        'Commercial use of a digital replica may continue after employment.',
        'Specify permitted campaigns, approval for each use, fees, deletion and a firm end date.'),
    Rule('retroactive_targets', 'Performance pay', (
        r'(?:sales |performance |revenue )?(?:targets?|quotas?|commission rates?|incentive thresholds?)',
        r'revis\w*|chang\w*|amend\w*|adjust\w*|reset\w*|recalculat\w*',
        r'retroactive\w*|retrospective\w*|after (?:the )?(?:period|quarter|year|month) (?:has )?(?:closed|ended)|'
        r'already (?:earned|accrued)|prior (?:periods?|quarters?|months?)',
    ), r'prospective\w* only|only (?:for )?future|cannot affect|will not affect|shall not affect|protected from',
        'Performance targets may change after the earning period, potentially reducing accrued pay.',
        'Ask to lock targets at the start of each period and protect amounts already earned.'),
    Rule('continuing_agency', 'Signing authority', (
        r'attorney|attorney-in-fact|appoint\w* (?:the )?(?:firm|company|employer|us)|authori[sz]\w*',
        r'(?:sign|execute|file|submit)\b.{0,60}\b(?:assignments?|documents?|deeds?|instruments?|forms?|agreements?)',
        r'your (?:name|behalf)|on behalf of (?:you|the employee)|employee.s (?:name|behalf)',
        r'after (?:exit|termination|departure|separation|employment|you (?:leave|resign))|survive\w* (?:termination|separation)|irrevocabl\w*',
    ), r'only (?:with|after) your (?:prior |written )?consent|expires? (?:at|on) termination|revocable by you',
        'The employer may retain authority to sign documents in your name after departure.',
        'Limit the documents covered, require notice and copies, and set an end date for this authority.'),
    Rule('rolling_probation', 'Probation', (
        r'probation\w*|trial period', r'extend\w*|extension\w*|renew\w*',
        r'repeatedly|indefinit\w*|any number of times|no (?:overall )?limit|without (?:an? )?(?:overall )?(?:limit|cap)|unlimited',
    ), r'only once|once only|maximum of|cannot exceed|at most',
        'Repeated extensions could leave the confirmation date open-ended.',
        'Ask for a maximum total period and automatic confirmation when it ends.', level='medium'),
)


def pattern(value):
    return re.compile(r'\b(?:' + value + r')\b')


# Compile once. Rules are maintained with the application, never supplied by the document.
CHECKS = tuple((rule, tuple(map(pattern, rule.signals)), pattern(rule.exclude),
                pattern(rule.support) if rule.support else None,
                pattern(rule.followup) if rule.followup else None) for rule in RULES)
NEGATED = pattern(
    r'(?:no|never|cannot|may not|will not|does not|do not|shall not|must not|is not|are not|'
    r'has no|have no|can not|not allowed to|not permitted to|need not)\b'
    r'.{0,55}?(?:forfeit\w*|lapse\w*|lost|personal debt|settle|repay\w*|recover\w*|return|'
    r'reset\w*|restart\w*|renew\w*|assign\w*|transfer\w*|buy[ -]?back|bought back|repurchase\w*|acquire\w*|'
    r'treated|deemed|count\w*|eras\w*|wipe\w*|delet\w*|withhold\w*|withheld|held|inspect\w*|access\w*|search\w*|examine\w*|scan\w*|review\w*|expir\w*|revis\w*|chang\w*|sign|execute|extend\w*|use|commercial rights)'
)
EMPLOYMENT = pattern(r'employ(?:ee|er|ment)s?|resign\w*|salary|payroll|probation\w*|job offer|staff|worker\w*')


def offer_findings(clauses):
    '''Yield one finding per risk per section. Keep adjacent evidence within the same offer.'''
    parts = [(ref, ' '.join(body.lower().replace('’', "'").split())) for ref, body in clauses]
    employment = any(EMPLOYMENT.search(body) for _, body in parts)
    for i, (ref, body) in enumerate(parts):
        seen = set()
        sentences = re.split(r'(?<=[.!?]) +|; +', body)
        for j, sentence in enumerate(sentences):
            # Resolve "that appointment" only after an explicit relocation statement.
            if j and re.search(r'\b(?:this|that|such) (?:appointment|move|assignment)\b', sentence):
                previous = sentences[j-1][-220:]
                if re.search(r'\b(?:new office abroad|new work location|transfer|relocation|posting)\b', previous):
                    sentence = previous + ' ' + sentence
            if NEGATED.search(sentence):
                continue
            for rule, required, exclude, support, followup in CHECKS:
                if rule.kind in seen or not all(p.search(sentence) for p in required):
                    continue
                if exclude.search(sentence):
                    continue
                if rule.kind == 'rolling_probation' and not employment:
                    continue  # e.g. subscription trial periods
                refs = [ref]
                if support:
                    candidates = [r for r, s in parts[max(0, i-3):i] if support.search(s)]
                    if len(candidates) == 1:
                        refs.insert(0, candidates[0])
                if followup and i + 1 < len(parts) and followup.search(parts[i + 1][1]):
                    # The last citation is the section that receives the risk flag.
                    refs.insert(0, parts[i + 1][0])
                seen.add(rule.kind)
                yield rule.topic, finding(rule.kind, rule.level, refs, rule.message, rule.action)
