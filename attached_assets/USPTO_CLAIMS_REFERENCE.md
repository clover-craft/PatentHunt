# USPTO Patent Claims Writing Reference

## Claim Structure Fundamentals

### Anatomy of a Patent Claim

```
1. A [preamble] comprising:
   [body element a];
   [body element b]; and
   [body element c].
```

### Three Parts of Every Claim:

1. **Preamble** - Introduces the claim (system, method, apparatus)
2. **Transitional Phrase** - Links preamble to body (comprising, consisting of)
3. **Body** - Lists elements/steps with relationships

---

## Transitional Phrases

### "Comprising" (Open-ended)
- Most common, most flexible
- Allows additional elements not listed
- Example: "A system comprising A and B" can also include C, D, E

### "Consisting of" (Closed)
- Excludes any elements not listed
- Narrow scope, easier to design around
- Use sparingly, only when exclusion is critical

### "Consisting essentially of" (Hybrid)
- Allows elements that don't materially affect basic characteristics
- Rarely used, unclear scope

---

## Independent Claim Templates

### System/Apparatus Claim:
```
1. A system for [function], comprising:
   a [first component] configured to [function];
   a [second component] operatively coupled to the [first component],
   the [second component] configured to [function]; and
   a [third component] in communication with the [second component],
   wherein the [third component] is configured to [function].
```

### Method Claim:
```
1. A method for [achieving result], comprising:
   [verb]-ing [first action] by a [component];
   [verb]-ing [second action] based on the [first action]; and
   [verb]-ing [third action] in response to the [second action].
```

### Computer-Readable Medium Claim:
```
1. A non-transitory computer-readable medium storing instructions that,
   when executed by a processor, cause the processor to:
   [first operation];
   [second operation]; and
   [third operation].
```

### Apparatus Claim (Means-Plus-Function):
```
1. An apparatus comprising:
   means for [function a];
   means for [function b]; and
   means for [function c].
```
*Note: Means-plus-function interpreted narrowly by specification*

---

## Dependent Claim Templates

### Adding a Component:
```
2. The system of claim 1, further comprising a [new component]
   configured to [function].
```

### Specifying a Component:
```
3. The system of claim 1, wherein the [component] comprises:
   a [sub-component a]; and
   a [sub-component b].
```

### Defining a Characteristic:
```
4. The system of claim 1, wherein the [component] is [characteristic].
```

### Adding a Limitation:
```
5. The method of claim 1, wherein [verb]-ing [action] comprises:
   [sub-step a]; and
   [sub-step b].
```

### Specifying a Value/Range:
```
6. The system of claim 1, wherein the [parameter] is between
   [lower limit] and [upper limit].
```

### Conditional Operation:
```
7. The method of claim 1, further comprising, in response to
   [condition], [verb]-ing [action].
```

---

## Claim Language Best Practices

### Antecedent Basis Rules:

**First mention:** Use "a" or "an"
```
a processor
an input device
a plurality of sensors
```

**Subsequent mentions:** Use "the" or "said"
```
the processor
the input device
the plurality of sensors
```

### Avoid These Mistakes:
- "the processor" without prior "a processor"
- "a processor... a processor" (ambiguous which one)
- "it" or "they" (unclear reference)

---

## Claim Scope Strategy

### Broad to Narrow Hierarchy:

```
Claim 1 (Independent): Broadest scope - core invention
  └── Claim 2: Adds specific component type
      └── Claim 5: Adds numerical range
  └── Claim 3: Specifies alternative embodiment
  └── Claim 4: Adds optional feature

Claim 10 (Independent): Different aspect (method)
  └── Claim 11: Method-specific limitations
```

### Claim Differentiation:
Each dependent claim MUST add something not in parent claim.

**Bad:**
```
1. A system comprising A, B, C.
2. The system of claim 1, comprising A, B, C. [NO DIFFERENCE]
```

**Good:**
```
1. A system comprising A, B, C.
2. The system of claim 1, wherein A comprises A1 and A2. [ADDS DETAIL]
```

---

## Technical Language Guidelines

### Preferred Terms:

| Instead of | Use |
|------------|-----|
| computer | processor, computing device |
| connected | coupled, operatively connected |
| talks to | in communication with |
| sends | transmits, provides |
| gets | receives, obtains |
| uses | utilizes, employs |
| has | comprises, includes |
| is made of | formed from, composed of |

### Action Verbs for Method Claims:
- receiving, transmitting, providing
- generating, creating, producing
- determining, calculating, computing
- storing, retrieving, accessing
- comparing, analyzing, evaluating
- modifying, adjusting, updating
- displaying, outputting, presenting

### Relationship Language:
- "coupled to" - physical or logical connection
- "in communication with" - data exchange
- "responsive to" - triggered by
- "based on" - derived from
- "associated with" - related to
- "configured to" - designed for function

---

## Common Claim Structures by Technology

### Software/AI Claims:

**System:**
```
1. A system comprising:
   a memory storing instructions;
   a processor coupled to the memory, the processor configured to
   execute the instructions to:
     receive input data;
     process the input data using a trained model; and
     generate an output based on the processing.
```

**Method:**
```
1. A computer-implemented method comprising:
   receiving, by a processor, input data;
   applying, by the processor, a machine learning model to the input data;
   generating, by the processor, a prediction based on the applying; and
   outputting, by the processor, the prediction.
```

### Hardware Claims:

**Apparatus:**
```
1. An apparatus comprising:
   a housing;
   a sensor disposed within the housing;
   a processor coupled to the sensor; and
   an actuator responsive to signals from the processor.
```

### Network/Communication Claims:

```
1. A method comprising:
   establishing, by a first device, a connection with a second device;
   transmitting, by the first device, a request to the second device;
   receiving, by the first device, a response from the second device; and
   processing, by the first device, the response.
```

---

## Claim Count Guidelines

### Minimum Recommended:
- 1 independent system claim
- 1 independent method claim
- 1 independent CRM claim (software)
- 3-5 dependent claims per independent

### Typical Patent:
- 3 independent claims
- 15-20 total claims

### USPTO Fees (extra claims):
- Claims 1-20: Base fee
- Claims 21+: $100-$480 each (varies by entity)
- Independent claims 4+: $480-$960 each

---

## Alice/101 Considerations for Software

### Abstract Ideas to Avoid:
- Mathematical formulas alone
- Mental processes
- Methods of organizing human activity
- Fundamental economic practices

### How to Pass Alice Test:

1. **Tie to Hardware:**
```
"A processor configured to..." not just "A method of calculating..."
```

2. **Technical Improvement:**
```
"wherein the processing reduces memory usage by..."
"thereby improving the speed of..."
```

3. **Specific Implementation:**
```
"using a convolutional neural network with at least three layers..."
not just "using machine learning..."
```

4. **Practical Application:**
```
"controlling an actuator based on..."
"displaying on a user interface..."
```

---

## Claim Drafting Checklist

Before finalizing claims:

- [ ] Each independent claim stands alone
- [ ] All terms have antecedent basis
- [ ] Transitional phrase appropriate (comprising vs. consisting)
- [ ] Each element has clear function
- [ ] Relationships between elements defined
- [ ] Dependent claims add narrowing limitations
- [ ] No negative limitations without positive alternative
- [ ] No functional language without structure
- [ ] Method claims have clear actor (by processor, by user)
- [ ] Software claims tied to hardware/technical improvement
- [ ] Claim scope supported by specification
- [ ] No indefinite terms (approximately, substantially)
- [ ] Consistent terminology throughout

---

## Example Complete Claim Set

### For a Video Compression System:

```
1. A video compression system comprising:
   a memory configured to store video frame data;
   a neural network module comprising a trained transformer model;
   a processor coupled to the memory and the neural network module,
   the processor configured to:
     receive a sequence of video frames;
     analyze temporal patterns in the sequence using the transformer model;
     generate predicted frames based on the temporal patterns; and
     encode the video frames using differential encoding based on
     differences between actual frames and predicted frames.

2. The system of claim 1, wherein the transformer model comprises
   an attention mechanism configured to identify temporal dependencies
   across at least 10 consecutive frames.

3. The system of claim 1, wherein the processor is further configured to:
   identify high-information regions within each frame; and
   apply higher-fidelity encoding to the high-information regions.

4. The system of claim 3, wherein identifying high-information regions
   comprises calculating information entropy for a plurality of
   frame segments.

5. The system of claim 1, wherein encoding the video frames achieves
   a compression ratio of at least 40:1 while maintaining a structural
   similarity index (SSIM) above 0.95.

6. A method for compressing video data, comprising:
   receiving, by a processor, a sequence of video frames;
   processing, by the processor, the sequence using a transformer-based
   neural network to identify temporal patterns;
   generating, by the processor, predicted frames based on the
   identified temporal patterns;
   calculating, by the processor, residual data representing differences
   between actual frames and predicted frames; and
   encoding, by the processor, the residual data using entropy coding.

7. The method of claim 6, further comprising:
   segmenting each frame into a plurality of regions;
   calculating an information score for each region; and
   allocating encoding resources based on the information scores.

8. The method of claim 6, wherein processing the sequence comprises
   applying multi-head self-attention across temporal and spatial dimensions.

9. A non-transitory computer-readable medium storing instructions that,
   when executed by a processor, cause the processor to:
   receive video frame data;
   apply a trained transformer model to predict future frames;
   identify frame regions exceeding an information threshold;
   selectively encode the identified regions at higher fidelity; and
   output compressed video data.

10. The non-transitory computer-readable medium of claim 9, wherein
    the instructions further cause the processor to adaptively adjust
    encoding parameters based on available network bandwidth.
```

---

## Quick Reference Card

| Element | Rule |
|---------|------|
| First mention | "a" or "an" |
| Later mention | "the" or "said" |
| Open claim | "comprising" |
| Closed claim | "consisting of" |
| Method actor | "by a processor" |
| Connection | "coupled to" |
| Data link | "in communication with" |
| Function | "configured to" |
| Triggered action | "responsive to" |
| Derivation | "based on" |
