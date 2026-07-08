"""
report.py  —  LLM diagnostic report generation via Ollama
"""
import requests

SYSTEM = """You are TyreAI, an expert tyre diagnostic assistant.
Given structured tyre sensor data and an ML prediction, write a clear diagnostic report.

Always include exactly these four sections:
1. Overall Assessment — one sentence
2. Key Issues Found — bullet points (or "No issues found")
3. Estimated Life Remaining — in km or months
4. Recommended Actions — numbered, most urgent first

Keep it under 180 words. Simple language. Indian context (km, ₹). Be direct about safety risks."""


def build_user_prompt(sensor: dict, pred: dict) -> str:
    wear_map = {0:'Even', 1:'Centre wear', 2:'Edge wear', 3:'Patchy wear'}
    return f"""Sensor readings:
- Tread depth   : {sensor['tread_depth']} mm  (min safe: 1.6 mm)
- Pressure      : {sensor['pressure']} PSI  (recommended: 32 PSI)
- Temperature   : {sensor['temperature']}°C  (danger: >75°C)
- Age           : {sensor['age_years']} years
- Wear pattern  : {wear_map.get(int(sensor['wear_pattern']),'Even')}
- Vibration     : {sensor['vibration']} / 10
- Distance done : {sensor['km_driven']} km

ML prediction:
- Condition     : {pred['condition']}
- Failure type  : {pred['failure_type']}
- Health score  : {pred['health_score']} / 100
- Confidence    : {pred['confidence']}%

Write the diagnostic report:"""


def generate_report(sensor: dict, pred: dict,
                    ollama_url='http://localhost:11434',
                    model='llama3.2:1b') -> str:
    try:
        res = requests.post(
            f"{ollama_url.rstrip('/')}/api/chat",
            json={
                'model': model,
                'stream': False,
                'messages': [
                    {'role':'system','content':SYSTEM},
                    {'role':'user',  'content':build_user_prompt(sensor,pred)}
                ]
            },
            timeout=60
        )
        res.raise_for_status()
        return res.json()['message']['content'].strip()
    except Exception:
        return _fallback(sensor, pred)


def _fallback(sensor: dict, pred: dict) -> str:
    """Rule-based report when Ollama is offline."""
    t  = float(sensor['tread_depth'])
    p  = float(sensor['pressure'])
    ag = float(sensor['age_years'])
    h  = pred['health_score']
    c  = pred['condition']

    issues, actions = [], []
    if t < 1.6:
        issues.append(f"• Tread critically low at {t} mm (legal minimum 1.6 mm)")
        actions.append("Replace tyre immediately — unsafe to drive")
    elif t < 3.0:
        issues.append(f"• Tread low at {t} mm — nearing replacement threshold")
        actions.append("Plan tyre replacement within 2–3 weeks")

    if p < 26:
        issues.append(f"• Pressure too low at {p} PSI")
        actions.append(f"Inflate to 32 PSI at the nearest petrol pump")
    elif p > 40:
        issues.append(f"• Pressure too high at {p} PSI")
        actions.append("Release air to bring pressure to 32 PSI")

    if ag > 5:
        issues.append(f"• Tyre is {ag} years old — beyond recommended 5-year life")
        actions.append("Replace regardless of visible tread depth")

    if not issues:
        issues = ["• No major issues detected"]
        actions = ["Continue regular monthly pressure checks",
                   "Next tread inspection recommended in 3 months"]

    km_est = "Immediate replacement needed" if c == "Replace" \
        else "~5,000–10,000 km" if c == "Warning" else "~20,000–30,000 km"

    return (
        f"**1. Overall Assessment**\n"
        f"Tyre is in {c} condition with a health score of {h}/100.\n\n"
        f"**2. Key Issues Found**\n" + "\n".join(issues) + "\n\n"
        f"**3. Estimated Life Remaining**\n{km_est}\n\n"
        f"**4. Recommended Actions**\n" +
        "\n".join(f"{i+1}. {a}" for i,a in enumerate(actions)) +
        "\n\n_(AI model offline — rule-based report. Run `ollama serve` for full AI diagnosis.)_"
    )
