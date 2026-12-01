// "Off the clock" on the About page, after "Meet Sam": the people behind the
// business. Family comes first, and sport is never far away.

import OutlineIcon from "@/components/shared/OutlineIcon";
import { SectionTitle } from "./AboutValues";

const SPORTS = ["Football", "Cricket", "Rugby", "Anything with a scoreboard"];

const HOUSE_RULES = [
  "Calls that fit around school pickup",
  "Kids wandering into the video call? Welcome",
  "Need to move a meeting? No guilt, no explanation needed",
];

export default function OffTheClock() {
  return (
    <section className="otc mt-10">
      <SectionTitle>Off the clock</SectionTitle>
      <div className="otc__grid">
        <article className="otc__card otc__card--family">
          <OutlineIcon className="otc__icon" strokeWidth={1.5}>
            <path d="M3 10.5 12 3l9 7.5" />
            <path d="M5 9v12h14V9" />
            <path d="M12 18s-3-1.8-3-3.9a1.6 1.6 0 0 1 3-.9 1.6 1.6 0 0 1 3 .9c0 2.1-3 3.9-3 3.9z" />
          </OutlineIcon>
          <h3>Family first</h3>
          <p>
            Ours and yours. Sam&apos;s a dad of three boys, so school runs, sick
            days and Saturday sideline duty are part of the week. If life gets
            in the way of a meeting or a deadline, just tell us. We&apos;ll work
            around it, no fuss.
          </p>
          <ul className="otc__rules" aria-label="House rules">
            {HOUSE_RULES.map((r) => (
              <li key={r}>
                <OutlineIcon className="otc__tick">
                  <polyline points="20 6 9 17 4 12" />
                </OutlineIcon>
                {r}
              </li>
            ))}
          </ul>
        </article>

        <article className="otc__card otc__card--sport">
          <OutlineIcon className="otc__icon" strokeWidth={1.5}>
            <circle cx="12" cy="12" r="10" />
            <path d="m12 7.5 4 2.9-1.5 4.6h-5L8 10.4z" />
            <path d="M12 2v5.5M16 10.4l5.2-1.8M14.5 15l3.3 4.6M9.5 15l-3.3 4.6M8 10.4 2.8 8.6" />
          </OutlineIcon>
          <h3>Sports mad</h3>
          <p>
            If there&apos;s a ball involved, it&apos;s probably on in the
            background. Sam&apos;s a lifelong Manchester United fan, which has
            taught him a lot about patience. The good news for you: we design
            better, defend our deadlines and deliver more reliably than United
            have managed lately.
          </p>
          <div
            className="scoreboard display-face"
            role="img"
            aria-label="Full time: Every Day Digital 1, Man Utd 0. Goal in the 90th minute: delivered on time."
          >
            <span className="scoreboard__ft">FT</span>
            <span className="scoreboard__team scoreboard__team--home">EDD</span>
            <span className="scoreboard__score">1–0</span>
            <span className="scoreboard__team">Man Utd</span>
            <span className="scoreboard__goal">
              ⚽ Delivered on time 90&apos;
            </span>
          </div>
          <ul className="otc__tags" aria-label="Sports we follow">
            {SPORTS.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </article>
      </div>
    </section>
  );
}
