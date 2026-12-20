export const metadata = { title: "About this demo" };
export default function About() {
  return (
    <article className="article">
      <h1>About this demo</h1>
      <div className="prose">
        <p>Copperkettle Coffee Club is a <strong>fictional company</strong>. It was created as a practice environment for learning to build and test an AI customer-service agent.</p>
        <p>Every product, price, policy, person and order on this site is invented. Nothing can be bought here, and no real customer data is stored.</p>
        <p>Some articles are deliberately imperfect (for example, one is outdated and one contradicts another) so that trainees can practise finding and fixing knowledge-base problems.</p>
      </div>
    </article>
  );
}
