export interface SampleAgreement {
  id: string
  title: string
  description: string
  text: string
  revisedOf?: string
}

const apartmentSections = {
  parties: '1. Parties and premises. This lease is between Meridian Court Properties (Landlord) and the undersigned tenant (Tenant) for Apartment 4B, Meridian Court, Rourkela, Odisha. The leased premises include the apartment and one bicycle parking space. No other parking or storage is included.',
  term: '2. Term and renewal. The lease begins 1 July 2026 and ends 30 June 2027. It automatically renews for successive periods of 12 months unless Tenant delivers written notice at least 60 days before the current term ends.',
  rent: '3. Rent. Tenant will pay ₹18,500 on the first day of each month by bank transfer to the account on the rent invoice. Landlord may increase rent at any time without prior notice. Landlord will acknowledge transfers by email within three business days.',
  deposit: '4. Security deposit. Tenant must pay a security deposit of INR 37,000 before receiving keys. The security deposit is forfeited in full if Tenant vacates early or fails to give notice, regardless of whether Landlord incurs any loss.',
  utilities: '5. Utilities and condition. Tenant pays for metered electricity and internet. Landlord pays the building maintenance assessment and residential water charges. The parties will sign a move-in condition schedule with dated photographs within five days of key handover.',
  maintenance: '6. Maintenance and access. Tenant must promptly report leaks, electrical faults and safety issues. Landlord is responsible for structural work and ordinary appliance breakdowns. Except in emergencies, Landlord will give 24 hours of written notice before entering and will arrange a reasonable time.',
  use: '7. Occupancy and alterations. The apartment is for residential use by the persons named on the lease. Guests may stay for up to 14 days in a calendar month. Tenant may not sublet or make a structural alteration without written consent. Normal wear is not damage.',
  exit: '8. Early termination. During the lock-in period of 12 months, early termination requires a penalty equal to three months of rent plus rent through the end of the notice period. Landlord may terminate this lease without prior notice for any breach.',
  late: '9. Overdue rent. If rent remains unpaid after five days, interest accrues at 3% per month, compounded monthly, on the overdue balance until it is paid.',
  notices: '10. Notices and move-out. Send formal notices to the email and postal address in the signature schedule. At handover, Tenant will return all keys, leave the unit reasonably clean, and attend a joint inspection if requested. The parties will record the meter readings at move-out.',
  dispute: '11. Governing law and forum. This lease is governed by the laws of India. The courts in Rourkela shall have exclusive jurisdiction over disputes arising under this lease.',
  signature: '12. Entire agreement. This lease and its signed condition schedule contain the agreement. If a provision is held unenforceable, the remaining provisions continue to apply. Each party will receive a signed copy.\n\nLandlord signature: ____________________    Date: __________\nTenant signature: _____________________    Date: __________',
}

const revisedApartmentSections = {
  ...apartmentSections,
  term: '2. Term and renewal. The lease begins 1 July 2026 and ends 30 June 2027. Renewal requires a new written agreement signed by both parties. Landlord will tell Tenant whether renewal is available at least 45 days before the end date.',
  rent: '3. Rent. Tenant will pay ₹18,500 on the first day of each month by bank transfer. Rent is fixed for the initial term and the parties must agree in writing on any new rent for a renewal. Landlord will acknowledge transfers by email within three business days.',
  deposit: '4. Security deposit. Tenant must pay a refundable security deposit of INR 37,000 before receiving keys. Landlord will return the balance within 21 days of handover, less only documented deductions permitted by law, and will provide an itemized statement.',
  exit: '8. Ending the lease. Either party may end the lease by giving 30 days of written notice, subject to applicable law. Tenant pays rent through the notice period. For a material breach, the party receiving notice has 14 days to remedy it where legally permissible.',
  late: '9. Overdue rent. If rent remains unpaid after five days, simple interest of 0.5% per month applies to unpaid principal only, subject to the maximum lawful rate.',
  dispute: '11. Governing law and forum. This lease is governed by the laws of India. Disputes shall be resolved by binding arbitration where permitted by law. For proceedings that may be brought in court, the courts in Rourkela shall have exclusive jurisdiction.',
}

export const samples: readonly SampleAgreement[] = [
  {
    id: 'apartment-lease',
    title: 'Apartment Rental Lease',
    description: 'A 12-month apartment lease with a deposit, renewal deadline, early-exit penalty, and variable rent.',
    text: ['RESIDENTIAL LEASE AGREEMENT', ...Object.values(apartmentSections)].join('\n\n'),
  },
  {
    id: 'internship-offer',
    title: 'Software Engineering Internship Offer Letter',
    description: 'A paid, four-month engineering internship with broad ownership and after-work restrictions.',
    text: `SOFTWARE ENGINEERING INTERNSHIP OFFER

15 May 2026

Dear Candidate,

Ternstack Labs is pleased to offer you a Software Engineering Internship, subject to the terms below. Your mentor will be assigned by Engineering and will provide a written project scope in your first week.

1. Appointment and term. The internship starts on 1 June 2026 and ends on 30 September 2026. The first week includes security orientation, project planning and access provisioning. The internship does not guarantee an offer of continuing employment.

2. Location and reporting. Your primary work location is the Bhubaneswar office. The mentor may approve up to two remote workdays per week. You will attend the weekly engineering review and demonstrate the internship project at the end of the term.

3. Stipend and expenses. The Company will pay a stipend of INR 30,000 per month by bank transfer on the final working day of the month, subject to required deductions. Approved business travel will be reimbursed within 30 days after submission of receipts.

4. Hours and availability. The regular schedule is 40 hours per week, Monday through Friday. Additional hours may be required near a release. Overtime is unpaid, including mandatory weekend release support.

5. Intellectual property. Intern assigns all inventions to the Company, including personal projects created during the term outside working hours or on the Intern’s own time. The Intern agrees to document technical decisions and hand over repositories at the end of the internship.

6. Outside work. For 12 months after the internship ends, Intern shall not work for any competitor that develops developer productivity software in India. The Company may grant exceptions by written consent.

7. Non-solicitation. For 12 months after the internship ends, Intern shall not directly or indirectly solicit any employee, contractor, customer or client of the Company with whom the Intern had contact during the internship.

8. Confidentiality. Keep confidential information in confidence indefinitely, whether it relates to technical, commercial or personnel matters. Return or delete copies of internal materials at the end of the internship. Nothing here limits a disclosure required by law.

9. Device and account access. Company may monitor personal devices used to access work resources and may retain records of activity for internal review. Report any loss of a device used for work to the security team immediately.

10. Termination. Company may terminate the internship without notice. Intern must provide 30 days of written notice. Accrued stipend and approved expenses will be processed in the next normal payment cycle.

11. Attribution and publicity. Intern waives all moral rights in internship deliverables to the extent permitted by law. Intern may not show the deliverables in a portfolio or public case study without prior written consent.

12. Governing law. This offer is governed by the laws of India. The parties will try to settle any dispute informally before bringing a claim in a court of competent jurisdiction.

Please return a signed copy within seven days. The offer, onboarding policies provided with it, and any written amendments signed by both parties constitute the terms of the internship.

For Ternstack Labs: ____________________    Date: __________
Candidate signature: ___________________    Date: __________`,
  },
  {
    id: 'freelance-agreement',
    title: 'Freelance Web Development Agreement',
    description: 'A fixed-price website build with a Net-90 invoice term, broad indemnity, and a liability cap for the client.',
    text: `WEB DEVELOPMENT SERVICES AGREEMENT

Effective 5 August 2026, between Juniper Trail Goods (Client) and the undersigned independent developer (Developer).

1. Scope. Developer will build a responsive product website with a home page, a product directory and detail template, a contact form, and an editor guide. Checkout, customer accounts, copywriting, translation, and ongoing hosting are outside scope.

2. Schedule. Client will deliver approved copy, product photos and brand assets within 10 business days. Developer will deliver a staging site within six weeks of receiving those assets. Each milestone includes one consolidated revision round. Delays to materials or approvals extend the schedule by the corresponding time.

3. Acceptance. Client will confirm acceptance or provide a written list of material deviations from the scope within seven business days of staging delivery. Developer will fix verified deviations in a reasonable time. New requests require a signed change order with adjusted fees and schedule.

4. Fixed fee. The project fee is USD 6,000. Developer will invoice $1,200 on kickoff, $2,400 on staging delivery and $2,400 on production launch. All invoices are payable Net-90 from receipt. Client will identify disputed line items in writing within 10 business days.

5. Costs and taxes. Client will purchase third-party subscriptions and domain services directly. Developer will not commit Client to additional charges without approval. Each party is responsible for its own taxes and business expenses.

6. Ownership and reuse. Upon final payment, Client owns the commissioned site design and custom code. Developer retains ownership of pre-existing libraries and general tools and licenses components embedded in the deliverables for use with the website. Developer grants Client a perpetual, irrevocable license to all content uploaded to Client’s project portal.

7. Publicity. Developer waives any moral rights in the deliverables to the extent permitted by law. Developer may not display the website in any portfolio or case study without Client’s written consent.

8. Confidential information. Each party will use non-public business information only for this project and share it only with staff who need it. The duties last two years after final delivery and do not cover public information, independent development, or disclosures required by law.

9. Indemnification and client cap. Developer will indemnify Client against any and all claims, losses and expenses arising from the project, regardless of fault. Client’s liability under this agreement shall not exceed the fees actually paid during the preceding 30 days.

10. Warranty support. Developer will correct reproducible defects in the agreed scope reported within 30 days after launch. This does not cover changes made by others, failures in third-party systems or new requirements. Additional support is available under a separate written order.

11. Cancellation and handover. Either party may terminate on 15 days of written notice. Developer will deliver completed work paid for as of the termination date, and Client will pay for accepted milestones and approved expenses. Each party will return or delete credentials it no longer needs.

12. Disputes and law. This agreement is governed by the laws of the State of New York. Disputes shall be resolved by binding arbitration. Each party waives the right to bring or participate in a class action arising from these services.

13. Agreement changes. This document and approved change orders are the complete agreement. Amendments require both parties’ written approval. Electronic signatures and counterpart copies have the same effect as an original.

Client signature: ______________________    Date: __________
Developer signature: ___________________    Date: __________`,
  },
  {
    id: 'apartment-lease-v2',
    title: 'Revised Apartment Lease (v2)',
    description: 'A revised lease with a refundable deposit and a fairer exit, plus a new arbitration requirement.',
    revisedOf: 'apartment-lease',
    text: ['RESIDENTIAL LEASE AGREEMENT', ...Object.values(revisedApartmentSections)].join('\n\n'),
  },
]
