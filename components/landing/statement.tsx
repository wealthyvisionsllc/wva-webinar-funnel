"use client";

const TEXT = "Your peace, family, and faith still come first.";

export function Statement() {
  const words = TEXT.split(" ");
  return (
    <section className="stmt" id="stmt">
      <div className="wrap">
        <p className="kick">A different standard</p>
        <p className="stmt-t" id="stmtt">
          {words.map((word, index) => (
            <span className={`w${word === "first." ? " hot" : ""}`} key={`${word}-${index}`}>
              {word}{" "}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
