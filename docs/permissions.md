# Planned permissions
Permissions must be enforced by the API, including record ownership.

| Data/action | Platform admin | Marketing manager | Sales manager | Sales employee |
| --- | --- | --- | --- | --- |
| Public content and bilingual publication | Manage | Manage | No | No |
| Inquiries/customers/deals | All | No private records | Department | Assigned records |
| Assignment/reassignment | Yes | No | Yes | No |
| Wizard rules | Manage | Wording only | Manage | Read relevant questions |
| Visitor analytics | View | View | Relevant summaries | No |
| Sales reporting | All | Aggregate conversion | Department | Own |
| Accounts/roles/settings | Manage | No | No | No |
| Archive/restore | All | Content domain | Sales domain | No |
| Permanent deletion | Controlled operation | No | No | No |
| Audit/raw metrics | Read, never rewrite | Authorized reports | Authorized reports | Authorized history |

Prevent deactivating the last administrator; revoke sessions on deactivation.
Publication permissions and testimonial attribution belong in content records.
Define retention and relationship handling before implementing permanent deletion.
