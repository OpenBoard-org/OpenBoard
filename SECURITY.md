# Security Policy

This policy describes how to report security vulnerabilities in OpenBoard and how the project handles them. OpenBoard is free software released under the GPL-3.0 licence and maintained by the Education Department (DIP) of the Canton of Geneva together with the community on GitHub (OpenBoard-org/OpenBoard).

## Supported versions

Security fixes are provided for the current stable release line (1.7.x) and for the development line (1.8.x, on the `dev` branch). Fixes for the stable line are released as patch versions. Fixes on the development line land on the `dev` branch and ship with the next minor release.

Older releases do not receive security patches. Please upgrade to the latest release. Fixes may be backported to earlier lines at the maintainers' discretion when a vulnerability is severe and the backport is low-risk.

| Version  | Branch  | Supported          |
| -------- | ------- | ------------------ |
| 1.8.x    | `dev`   | Yes (development)  |
| 1.7.x    | `main`  | Yes (stable)       |
| < 1.7    | -       | No                 |

## Reporting a vulnerability

**Please do not report security vulnerabilities through public GitHub issues, pull requests, discussions or forums.**

Report privately using one of these channels:

- **Preferred:** GitHub private vulnerability reporting on this repository (Security tab, then "Report a vulnerability").

English or French is preferred, but reports in other languages are welcome.

## What to include

A useful report helps us reproduce and fix the issue quickly. Please include, where possible:

- The OpenBoard version and operating system (Windows, macOS or Linux distribution).
- A description of the issue and its likely impact.
- Step-by-step reproduction instructions, or a proof-of-concept file, document or web widget.
- Whether the issue is already public, and whether you plan to disclose it.

Please test only against systems and data you own or are authorised to test. Do not access, modify or keep data beyond what is needed to demonstrate the issue.

## Response process and target timelines

These are target timelines, not guarantees. OpenBoard is maintained by a small team of volunteers and public-sector staff.

- **Acknowledgement:** within 7 days of receiving the report.
- **Triage and severity assessment:** within 14 days, including a request for more information if needed.
- **Fix development:** high-severity issues are prioritised for the next patch release. Lower-severity issues are scheduled in normal development.
- **Status updates:** the reporter is kept informed at least every 30 days until the issue is resolved.

Severity is assessed with CVSS as a reference point, adjusted for the classroom context in which OpenBoard is used.

## Coordinated disclosure

We ask reporters to keep the issue confidential until a fix is released, or 90 days have passed since the report, whichever comes first. We may agree a different timeline where a fix needs more time, or where active exploitation is known.

After a fix is released, we publish a GitHub security advisory describing the issue, the affected versions and the fixed version. Reporters are credited by name or handle unless they ask to remain anonymous.

## Scope

**In scope**

- Code execution, privilege escalation, or file access beyond what the user has been granted.
- Unsafe handling of opened or imported files (for example .ubz files, SVG, images, PDFs or media) that leads to code execution or data exposure.
- Vulnerabilities in the embedded web widget and Qt WebEngine integration that allow escape from the widget's intended restrictions.
- Exposure of personal data or credentials stored or transmitted by OpenBoard.
- Supply-chain issues in the build and release process.

**Out of scope**

- Issues that require physical access to an unlocked computer.
- Denial of service through very large or malformed local files, unless it can be triggered remotely.
- Vulnerabilities in third-party web content opened inside a web widget. Please report those to the site concerned.
- Reports produced solely by automated scanners without a demonstrated impact.

## Secure development guidance for contributors

- Keep dependencies (Qt, libraries and build tools) on supported versions, and track their security advisories.
- Do not execute or evaluate content from documents, widgets or network sources without validation.
- Review changes to file parsing, network access, the web widget bridge and the update mechanism with particular care.
- Never commit secrets, signing keys or credentials.
- For a security-relevant change that is not yet fixed publicly, coordinate through the private channel above before making it public.

## Guidance for schools and institutions deploying OpenBoard

- Install only official releases from the project website or GitHub releases, and verify checksums where they are published.
- Keep the installed version current, since older releases do not receive security fixes.
- Restrict write access to shared installation folders and shared lesson files.
- Review which web widgets and external resources teachers may embed in lessons.
- Apply the same account, device and backup controls used for other classroom software.

## Policy review

The maintainers review this policy at least once a year, and whenever the reporting process changes. Material changes are announced in the repository and in the release notes.
