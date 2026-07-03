# AffProf — Link Management & Analytics SaaS

A production-ready, solo-built link management and tracking platform designed for affiliates, content creators, and coaches to centralize, monetize, and optimize their distributed digital assets. 

The application is architected as two decoupled repositories—a marketing site and an independent product dashboard—enabling isolated development workflows and optimized deployment cycles.

## 🚀 Key Architectural Features

*   **Advanced Tracking & Analytics:** Generates branded short links providing real-time, granular click tracking including country, device type, and HTTP referrer.
*   **Automated Resiliency & Revenue Protection:** Integrated continuous, automated cron jobs for broken-link detection. Features **Fallback Routing** to automatically redirect traffic to a pre-configured backup URL if a primary destination goes down, directly preserving affiliate revenue streams.
*   **Dynamic Asset Generation:** Custom-branded QR code generation on-the-fly, combined with comprehensive native UTM parameter support.
*   **Decoupled Enterprise Authentication:** Core identity and access flows are delegated to **Qodari IAM** (a custom internal Identity and Access Management service), providing secure Multi-Factor Authentication (MFA) and immutable audit logging out of the box without introducing auth bloat to the application codebase.
*   **Production Capabilities:** Supports multi-variable CSV bulk data imports, localized multilingual routing (English/Spanish), and fully integrated production subscription billing.

## 🛠️ Technical Stack

*   **Frontend & Application Logic:** Next.js (Full-stack architecture)
*   **Database & ORM:** PostgreSQL hosted on Neon, managed via Drizzle ORM
*   **Payments & Billing:** Stripe Core API
*   **Transactional Email System:** Resend
*   **Security & Identity:** Custom OAuth2 Infrastructure via Qodari IAM

## 📦 DevOps & Infrastructure

*   **Containerization:** Automated multi-stage Docker builds configured via CI/CD.
*   **Image Registry:** Versioned builds automatically pushed to DockerHub.
*   **Orchestration & Hosting:** Managed and deployed via Dokploy on an isolated DigitalOcean Droplet VPS.
