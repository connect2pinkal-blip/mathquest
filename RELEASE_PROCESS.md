# How MathQuest changes reach her phone

1. **Develop** – changes are made on the `develop` branch.
2. **QA (automatic)** – every upload runs `tests/data.cjs` (country/state data checks) and `tests/qa.cjs` (plays every screen on 3 phone sizes and fails on any error, broken layout or lost progress). If QA fails, no app is built.
3. **UAT (Dad)** – a passing `develop` build publishes **MathQuest Beta** (separate app, installs alongside the real one):
   https://github.com/connect2pinkal-blip/mathquest/releases/download/beta/MathQuest-Beta.apk
4. **Approval** – only after Dad says "approved" is `develop` merged into `main`.
5. **Production** – `main` runs QA again and publishes the real app:
   https://github.com/connect2pinkal-blip/mathquest/releases/download/latest/MathQuest.apk
