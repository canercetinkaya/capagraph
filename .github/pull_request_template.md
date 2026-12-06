## Summary

Briefly describe what this PR changes and why.

## Zero-Hallucination & Compliance Checklist

- [ ] Every added/modified vendor claim cites a live, `robots.txt`-allowed official `https://` URL registered in `config/vendor_registry.json` (PDFs < 12 months old).
- [ ] `npm run check:compliance` passes (`0` policy, scope, ontology, EU AI Act, or typography violations).
- [ ] `python3 -m unittest discover -s scripts/tests -v` passes (`100%` green).
- [ ] `npm run test:accuracy && npm run test:milp` passes (`115/115` accuracy & `25/25` exact MILP optimality).
- [ ] `npx tsc --noEmit && npm run lint && npm run build` passes with `0` errors.
