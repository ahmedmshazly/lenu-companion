import AntennaMark from './illustrations/AntennaMark';

// BreathingZone — the near-empty warm-white pause between sections
// (DESIGN.md §4.1.2 + §4.1.7, §5.3): one line, alone, in large type,
// with the antenna mark above it as the divider into the next section
// (§2.4). No button, no paragraph, nothing else competes. Used twice:
// the demo-first promise after the hero, and the ownership promise
// between work and process.
//
// Extracted from App.tsx (PLAN.md §5, remaining App.tsx composition).
// Moved verbatim: only the line arrives as a prop.
export default function BreathingZone({ line }: { line: string }) {
  return (
    <div className="breathing-zone wrap" data-reveal="true">
      <AntennaMark className="breathing-mark" />
      <p className="breathing-line">{line}</p>
    </div>
  );
}
