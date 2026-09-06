# Naming and team conventions
- Feature folders: plural lowercase, hyphens for multiple words (inquiries, team-members).
- Components: PascalCase.jsx (InquiryWizard.jsx).
- Hooks: useInquiries.js. Other feature files: inquiries.service.js.
- Functions and variables: camelCase (assignInquiry, assignedEmployee).
- Booleans: isPublished, hasAttachments, canAssignInquiry.
- Constants/environment: UPPER_SNAKE_CASE.
- API collections: /api/v1/inquiries.
- Database tables/columns: snake_case; map JavaScript attributes explicitly.
- Migrations: YYYYMMDDHHMM-description.js.

Project means portfolio work; inquiry means incoming request; customer means person/company;
deal means commercial opportunity. Use sales-manager and sales-employee in code; CRS is sales.
Each task states feature owner, outcome, API contract, permissions, dependencies and checks.
Keep tests beside source. Use JSDoc where it clarifies interfaces. Avoid clever abbreviations.
Never return ORM records blindly: explicitly select public response fields.
