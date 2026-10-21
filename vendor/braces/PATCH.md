# Local braces mitigation v0.1.0

Upstream braces 3.0.3, MIT license retained. The parser rejects AST nesting at
64 stack entries for both parentheses and braces before recursive consumers
can overflow. No upstream fixed version was available at inspection.
This is a maintained local fork, not an upstream security clearance. npm audit
does not match local packages against its upstream advisory; regression tests
are mandatory. Replace with a verified upstream fix when available.
