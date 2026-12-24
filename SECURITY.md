# Security Policy

SecureCloud takes the security and privacy of user data seriously.
This document explains how to report potential security vulnerabilities responsibly.

## Supported Versions

| Version | Security Support |
|---------|------------------|
| Latest main branch | Supported |
| Previous development versions | Not actively maintained |

## Reporting a Vulnerability

If you discover a potential security vulnerability, please report it privately.

**Security Contact:** palrajthevar.tech@gmail.com

**Email Subject:** [SecureCloud] Security Vulnerability Report

Please avoid publicly disclosing vulnerabilities through GitHub Issues or Discussions before they have been reviewed.

## Information to Include

- Description of the vulnerability.
- Affected component or feature.
- Potential security impact.
- Relevant environment information.
- Sanitized screenshots or logs.
- Suggested remediation, if available.

Never include real passwords, authentication tokens, private keys or personal user data.

## Security Scope

Security reports may include concerns related to:

- Authentication and session management.
- File access and authorization.
- File upload and download handling.
- Sharing permissions and expiration.
- Administrative access controls.
- Database and cloud storage configuration.
- Sensitive information exposure.
- Dependency security.

## Responsible Disclosure

When reporting security concerns:

- Only test environments you own or are authorized to assess.
- Respect user privacy and data confidentiality.
- Avoid activities that disrupt application availability.
- Allow reasonable time for investigation and remediation.

## Security Recommendations

For developers deploying SecureCloud:

- Keep environment variables private.
- Use strong and unique session secrets.
- Maintain private cloud storage buckets.
- Restrict database access appropriately.
- Keep dependencies updated.
- Enable HTTPS in production.
- Regularly review application activity logs.

## Project Status

SecureCloud is an academic cloud computing project.
It has not undergone independent security certification.

## Acknowledgements

Thank you to everyone who contributes to improving the security and reliability of SecureCloud.
