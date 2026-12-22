const tips = [
  {
    title: "Show the result",
    detail: "Add a number or outcome to your strongest project bullets.",
  },
  {
    title: "Lead with the role",
    detail: "Put your target role and most relevant skills near the top.",
  },
  {
    title: "Keep it easy to scan",
    detail: "Use short bullets and clear section headings throughout.",
  },
] as const;

export default function ResumeTips() {
  return (
    <aside className="resume-tips" aria-labelledby="resume-tips-title">
      <p className="resume-tips-kicker">A QUICK POLISH</p>
      <h3 id="resume-tips-title">3 small tips for your resume</h3>
      <ol>
        {tips.map((tip) => (
          <li key={tip.title}>
            <strong>{tip.title}</strong>
            <span>{tip.detail}</span>
          </li>
        ))}
      </ol>
    </aside>
  );
}
