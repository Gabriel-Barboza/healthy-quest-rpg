"""
Healthy Quest RPG — Multi-Agent SDLC Workflow (`run_workflow`).

Usage via `run_workflow`:
  ScriptPath: "<workspace>/.agents/workflows/feature-sdlc.py"
  Args: {
    "feature": "Short description of the feature or change",
    "touches_widgets": true,
    "touches_android": false
  }
"""

feature = args.get("feature", "").strip()
touches_widgets = bool(args.get("touches_widgets", False))
touches_android = bool(args.get("touches_android", False))

if not feature:
    raise ValueError("Missing required arg: 'feature'")

# ------------------------------------------------------------------
# PHASE 1: ARCHITECTURE & CONTRACTS
# ------------------------------------------------------------------
phase("1. Architecture & Contracts")
plan_schema = {
    "type": "object",
    "properties": {
        "spec_summary": {"type": "string"},
        "tasks": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "track": {"type": "string"},
                    "files": {"type": "array", "items": {"type": "string"}},
                    "instructions": {"type": "string"},
                },
                "required": ["track", "files", "instructions"],
            },
        },
    },
    "required": ["spec_summary", "tasks"],
}

architect = agent(
    prompt=(
        "You are the Lead Architect for Healthy Quest RPG. "
        "Read AGENTS.md, docs/architecture.md, and relevant .agents/rules/ files. "
        "Design a clean, modular, non-overlapping task breakdown for the requested feature. "
        "Each task must own disjoint files so specialist agents can execute cleanly."
    ),
    role="Lead Architect",
    type_name="research",
)

plan = await architect(
    (
        f"Feature request: {feature}\n"
        f"Touches widgets: {touches_widgets}\n"
        f"Touches Android APK: {touches_android}\n\n"
        "Return a concise spec_summary and a list of disjoint implementation tasks "
        "(e.g., Web UI/Logic, Pixel Art/Sprites, Sync/API, Widgets/Android if applicable)."
    ),
    plan_schema,
)
log(f"Spec: {plan['spec_summary']}")
log(f"Tracks planned: {[t['track'] for t in plan['tasks']]}")

# ------------------------------------------------------------------
# PHASE 2: SPECIALIST IMPLEMENTATION (PARALLEL REVIEW / SEQUENTIAL APPLY)
# ------------------------------------------------------------------
phase("2. Specialist Implementation")

async def run_track(task):
    skill_hint = ""
    if touches_widgets and ("widget" in task["track"].lower() or "android" in task["track"].lower()):
        skill_hint = "Read and strictly follow .agents/skills/sync-widgets/SKILL.md. "
    elif "sprite" in task["track"].lower() or "pixel" in task["track"].lower():
        skill_hint = "Read and strictly follow .agents/skills/pixel-art-sprites/SKILL.md. "

    worker = agent(
        prompt=(
            f"You own the '{task['track']}' track for Healthy Quest RPG. "
            f"Allowed files: {task['files']}. "
            f"{skill_hint}"
            "Follow AGENTS.md and all rules in .agents/rules/ (zero OS emojis, 32-bit aesthetic, mobile-first 412x915). "
            f"Instructions:\n{task['instructions']}\n\n"
            "Implement the changes cleanly and summarize modified files."
        ),
        schema={"type": "string"},
        role=f"Specialist: {task['track']}",
        type_name="self",
    )
    return await worker

# Run tracks in pipeline on the shared workspace to prevent file conflicts while keeping clear specialist isolation
track_results = await pipeline(plan["tasks"], run_track)
for t, res in zip(plan["tasks"], track_results):
    log(f"[{t['track']}] {res}")

# ------------------------------------------------------------------
# PHASE 3: QUALITY GATE & RELEASE CHECKLIST
# ------------------------------------------------------------------
phase("3. Quality Gate & Verification")
qa_agent = agent(
    prompt=(
        "You are the QA Gatekeeper for Healthy Quest RPG. "
        "1. Run `powershell -ExecutionPolicy Bypass -File scripts/checks/quality-gate.ps1`. "
        "2. Verify sw.js CACHE_NAME was bumped if web files changed. "
        "3. Verify zero OS emojis and clean syntax. "
        "Return a concise pass/fail report with any remaining release steps (e.g., push to main & mobile 412x915 browser check)."
    ),
    schema={
        "type": "object",
        "properties": {
            "passed": {"type": "boolean"},
            "summary": {"type": "string"},
        },
        "required": ["passed", "summary"],
    },
    role="QA Gatekeeper",
    type_name="self",
)
qa_report = await qa_agent
log(f"QA Gate passed={qa_report['passed']}: {qa_report['summary']}")
print(qa_report)
