# USPTO Provisional Patent Application Writing Guide

## Document Structure Overview

A complete USPTO provisional patent application consists of:

1. **Cover Sheet** (USPTO Form SB/16)
2. **Application Data Sheet (ADS)** (USPTO Form ADS)
3. **Specification** (Technical Description)
4. **Claims** (Independent and Dependent)
5. **Abstract** (150 words max)
6. **Drawings** (if applicable)
7. **Declaration/Oath** (for non-provisional)

---

## 1. COVER SHEET (SB/16)

### Required Fields:
- Invention Title (500 characters max)
- Inventor Name(s), Residence, Citizenship
- Correspondence Address
- Entity Status (Micro/Small/Large)
- Application Type (Provisional/Non-Provisional)

### Entity Status Definitions:
- **Micro Entity**: Gross income < $206,109 (2024), not named on >4 previous applications
- **Small Entity**: <500 employees, not assigned to large entity
- **Large Entity**: All others

---

## 2. APPLICATION DATA SHEET (ADS)

### Section A - Application Information
- Application Type: Provisional Patent Application
- Subject Matter: Utility
- Title of Invention: [Descriptive title, 500 chars max]

### Section B - Inventor Information
For each inventor:
- Legal Name (First, Middle, Last, Suffix)
- Residence (City, State/Province, Country)
- Mailing Address
- Citizenship

### Section C - Correspondence Information
- Customer Number OR Address
- Email Address (required for electronic filing)
- Phone Number

### Section D - Representative Information
- Registration Number (if using patent attorney/agent)
- Name and Address

### Section E - Domestic Benefit/National Stage Information
- Prior Application Number (if continuation/CIP)
- Filing Date
- Relationship (continuation, divisional, CIP)

### Section F - Foreign Priority Information
- Application Number
- Country
- Filing Date

### Section G - Assignee Information
- Name (Person or Organization)
- Address
- Percentage of ownership

---

## 3. SPECIFICATION

### Required Sections (in order):

#### Title of the Invention
- Descriptive, not marketing language
- Should include key technical elements
- Example: "System and Method for Adaptive Neural Network-Based Video Frame Prediction"

#### Cross-Reference to Related Applications
- Reference any parent/prior applications
- Include application numbers and filing dates

#### Statement Regarding Federally Sponsored Research
- Required if government funded
- Otherwise: "Not applicable"

#### Background of the Invention

**Field of the Invention:**
- Single sentence stating technical field
- Example: "The present invention relates to video compression technology, and more particularly to systems and methods for predictive frame encoding using machine learning."

**Description of Related Art:**
- Describe existing solutions (prior art)
- Explain their limitations WITHOUT disparaging
- Set up the problem your invention solves
- 3-5 paragraphs typical

#### Summary of the Invention
- Brief overview of the invention
- State the problem solved
- Describe the solution at high level
- 2-4 paragraphs typical

#### Brief Description of the Drawings
- List each figure and what it shows
- Format: "FIG. 1 is a block diagram illustrating..."
- "FIG. 2 is a flowchart showing..."

#### Detailed Description of Preferred Embodiments

**Structure:**
1. Overview paragraph
2. System architecture description
3. Component-by-component explanation
4. Process/method flow description
5. Alternative embodiments
6. Specific examples with numbers/values

**Best Practices:**
- Use reference numerals consistently (100, 102, 104...)
- Define all technical terms on first use
- Describe at least one complete embodiment
- Include alternative implementations
- Use "may," "can," "in some embodiments" for flexibility
- Avoid absolute language like "must" or "always"

**Example Language:**
- "In accordance with one embodiment..."
- "The system 100 comprises..."
- "In operation, the processor 102 receives..."
- "In alternative embodiments, the method may..."

---

## 4. CLAIMS

### Structure:

#### Independent Claims
- Stand alone, define complete invention
- Typically 1-3 independent claims
- Cover different aspects (system, method, device)

**Format:**
```
1. A [system/method/apparatus] for [function], comprising:
   [element a];
   [element b] configured to [function]; and
   [element c] operatively connected to [element b].
```

#### Dependent Claims
- Reference independent claim
- Add narrowing limitations
- Build claim hierarchy

**Format:**
```
2. The [system/method] of claim 1, wherein [element] further comprises [limitation].

3. The [system/method] of claim 1, wherein [element] is configured to [specific function].
```

### Claim Writing Rules:

1. **Single sentence** - Each claim is one sentence (use semicolons, commas)
2. **Antecedent basis** - First mention: "a processor"; Later: "the processor"
3. **Positive limitations** - State what IS, not what ISN'T
4. **Means-plus-function** - Avoid unless necessary (narrow interpretation)
5. **Claim differentiation** - Each claim must add something new

### Claim Types:

**System/Apparatus Claims:**
- Physical components and connections
- "A system comprising: a memory; a processor coupled to the memory..."

**Method Claims:**
- Process steps in order
- "A method comprising: receiving data; processing the data; outputting a result..."

**Computer-Readable Medium Claims:**
- Software implementation
- "A non-transitory computer-readable medium storing instructions that, when executed..."

---

## 5. ABSTRACT

### Requirements:
- 150 words maximum
- Single paragraph
- No legal phraseology
- Technical summary only
- No claims language

### Format:
```
A [system/method] for [primary function] is disclosed. The [invention] includes [key components/steps]. The [primary advantage] is achieved by [key mechanism]. The [invention] enables [practical benefit].
```

### Example:
```
A video compression system utilizing transformer-based neural networks for predictive frame encoding is disclosed. The system analyzes temporal patterns in video sequences to predict future frames with high accuracy, reducing bandwidth requirements by up to 40%. A selective encoding module identifies high-information regions for priority processing while applying lighter compression to predictable areas. The system operates in real-time on standard GPU hardware, enabling deployment in streaming applications without specialized infrastructure.
```

---

## 6. DRAWINGS

### Requirements:
- Black and white line drawings (preferred)
- Margins: Top 2.5cm, Left 2.5cm, Right 1.5cm, Bottom 1cm
- Figure numbers: FIG. 1, FIG. 2, etc.
- Reference numerals match specification
- No photographs unless essential

### Common Figure Types:
- Block diagrams (system architecture)
- Flowcharts (method steps)
- Circuit diagrams (electronic systems)
- Perspective views (physical devices)
- Cross-sections (internal structure)

---

## 7. FORMATTING REQUIREMENTS

### Document Formatting:
- Paper size: US Letter (8.5" x 11") or A4
- Margins: 2cm minimum all sides
- Font: Times New Roman 12pt or equivalent
- Line spacing: 1.5 or double
- Page numbers: Centered bottom
- Paragraph numbering: [0001], [0002], etc. (optional but recommended)

### Filing Requirements:
- PDF format for electronic filing
- Each section may be separate file
- Total file size limits apply
- Drawings in separate PDF

---

## 8. COMMON MISTAKES TO AVOID

1. **Overclaiming** - Claims broader than specification support
2. **Missing antecedent basis** - "the processor" without "a processor" first
3. **Negative limitations** - "without X" instead of positive alternatives
4. **Marketing language** - "revolutionary" or "best" in claims
5. **Inconsistent terminology** - Switching terms (processor/CPU/computer)
6. **Missing embodiments** - Not enough detail to enable reproduction
7. **Absolute statements** - "always" or "never" limits flexibility
8. **Prior art omission** - Not citing known relevant patents

---

## 9. PATENTABILITY REQUIREMENTS

### Novelty (35 U.S.C. 102)
- Invention must be new
- Not disclosed in prior art
- No public use/sale >1 year before filing

### Non-Obviousness (35 U.S.C. 103)
- Not obvious to person of ordinary skill
- Consider combinations of prior art
- Document unexpected results

### Utility (35 U.S.C. 101)
- Must have practical application
- Specific, substantial, credible utility
- Not abstract idea, law of nature, or natural phenomenon

### Enablement (35 U.S.C. 112)
- Specification must enable reproduction
- Person of ordinary skill can make/use
- No undue experimentation required

### Written Description (35 U.S.C. 112)
- Show possession of invention
- Support all claim elements
- Sufficient detail for claims scope

---

## 10. PROVISIONAL VS. NON-PROVISIONAL

### Provisional Application:
- 12-month pendency
- No examination
- Lower fees ($320 micro entity)
- Establishes priority date
- No formal claims required (but recommended)

### Non-Provisional Application:
- Full examination
- Higher fees
- Requires formal claims
- Must claim priority to provisional within 12 months

### Conversion Strategy:
1. File provisional with complete specification
2. Continue development during 12 months
3. File non-provisional with refined claims
4. Add any improvements as continuation-in-part

---

## 11. COST ESTIMATES (2024-2025)

### USPTO Fees:
| Fee Type | Micro | Small | Large |
|----------|-------|-------|-------|
| Provisional Filing | $320 | $640 | $1,280 |
| Non-Provisional Filing | $400 | $800 | $1,600 |
| Search Fee | $180 | $360 | $720 |
| Examination Fee | $200 | $400 | $800 |
| Issue Fee | $300 | $600 | $1,200 |

### Typical Total Costs:
- DIY Provisional: $320-$1,280
- Attorney-Assisted Provisional: $2,000-$5,000
- Full Non-Provisional (attorney): $8,000-$15,000

---

## 12. TIMELINE

1. **Invention conception** - Document with dated notes
2. **Prior art search** - 1-2 weeks
3. **Provisional drafting** - 2-4 weeks
4. **Provisional filing** - Same day
5. **Development period** - Up to 12 months
6. **Non-provisional filing** - Before provisional expires
7. **Examination** - 18-36 months average
8. **Office actions** - 2-3 rounds typical
9. **Issuance** - Total 2-4 years

---

## 13. QUALITY CHECKLIST

Before filing, verify:

- [ ] Title accurately describes invention
- [ ] All inventors listed correctly
- [ ] Entity status determined
- [ ] Background explains problem clearly
- [ ] Specification enables reproduction
- [ ] At least one complete embodiment described
- [ ] Reference numerals consistent
- [ ] Claims have proper antecedent basis
- [ ] Independent claims cover core invention
- [ ] Dependent claims add meaningful limitations
- [ ] Abstract under 150 words
- [ ] Drawings referenced correctly
- [ ] All technical terms defined
- [ ] No marketing/subjective language
- [ ] Prior art acknowledged appropriately
