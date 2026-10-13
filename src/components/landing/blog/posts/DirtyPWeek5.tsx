import './dirtyp-week5.css'
import { AWARDS, GAMES, RANKINGS, WEEK_6, type Ranking } from './dirtyPWeek5Data'

/* Shared y-scale for every team's sparkline, so the lines compare across teams. */
const SPARK_LO = 50
const SPARK_HI = 175
const WEEK_AVERAGE = 103.86

function Sparkline({ values }: { values: number[] }) {
  const width = 120
  const height = 34
  const y = (v: number) => height - 4 - ((v - SPARK_LO) / (SPARK_HI - SPARK_LO)) * (height - 8)
  const xs = values.map((_, i) => 4 + (i * (width - 8)) / (values.length - 1))
  const line = values.map((v, i) => `${xs[i].toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const area = `4,${height - 4} ${line} ${xs[xs.length - 1].toFixed(1)},${height - 4}`
  const last = values[values.length - 1]

  return (
    <svg
      className="dp5-spark"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Weekly scores: ${values.map((v) => v.toFixed(1)).join(', ')}`}
    >
      <line x1="4" x2={width - 4} y1={y(WEEK_AVERAGE)} y2={y(WEEK_AVERAGE)} className="dp5-spark-avg" />
      <polygon points={area} className="dp5-spark-area" />
      <polyline points={line} className="dp5-spark-line" />
      <circle cx={xs[xs.length - 1]} cy={y(last)} r="2.6" className="dp5-spark-dot" />
    </svg>
  )
}

function Movement({ rank, lastWeek }: { rank: number; lastWeek: number }) {
  const delta = lastWeek - rank
  if (delta > 0) return <span className="dp5-mv dp5-mv-up" title={`Up ${delta} from last week`}>▲{delta}</span>
  if (delta < 0) return <span className="dp5-mv dp5-mv-down" title={`Down ${-delta} from last week`}>▼{-delta}</span>
  return <span className="dp5-mv dp5-mv-flat" title="Same as last week">=</span>
}

function RankingEntry({ entry, rank }: { entry: Ranking; rank: number }) {
  return (
    <li className="dp5-pr">
      <div className="dp5-pr-rank" aria-hidden="true">{rank}</div>
      <div className="dp5-pr-main">
        <div className="dp5-pr-head">
          <h3 className="dp5-pr-name">{entry.team}</h3>
          <Movement rank={rank} lastWeek={entry.lastWeek} />
        </div>
        <div className="dp5-pr-meta">
          <span><b>{entry.record}</b> record</span>
          <span><b>{entry.standings}</b> in standings</span>
          <span><b>{entry.allPlay}</b> all-play</span>
          <span><b>{entry.pointsFor.toFixed(2)}</b> PF</span>
        </div>
        <div
          className="dp5-field"
          role="img"
          aria-label={`Power index ${entry.index.toFixed(1)} on a 0 to 100 scale, 50 is league average`}
        >
          <div className="dp5-field-fill" style={{ width: `${entry.index}%` }} />
          <div className="dp5-field-mid" />
          <span className="dp5-field-num">{entry.index.toFixed(1)}</span>
        </div>
        <p className="dp5-pr-lede">{entry.headline}</p>
        <p>{entry.summary}</p>
        <dl className="dp5-gbu">
          <div className="dp5-g"><dt>The good</dt><dd>{entry.good}</dd></div>
          <div className="dp5-b"><dt>The bad</dt><dd>{entry.bad}</dd></div>
          <div className="dp5-u"><dt>The ugly</dt><dd>{entry.ugly}</dd></div>
        </dl>
      </div>
      <div className="dp5-pr-spark">
        <Sparkline values={entry.weekly} />
        <span>W1 to W5</span>
      </div>
    </li>
  )
}

export function DirtyPWeek5() {
  return (
    <article className="dirtyp-w5">
      <div className="dp5-wrap">
        <header className="dp5-hero">
          <div className="dp5-eyebrow">The Dirty P · 2026 · Week 5</div>
          <h1>
            Week 5 <span>Recap &amp; Power Rankings</span>
          </h1>
          <div className="dp5-firstdown" aria-hidden="true" />
          <p className="dp5-dek">
            Two 1-3 teams put up the two best scores, and step-substation finally lost. Austin and
            Skatteboys are the only 4-1 teams left, and they play each other next.
          </p>
          <p className="dp5-byline">Scores through Monday night, Oct 12. Rankings as of Oct 13.</p>
        </header>

        <section className="dp5-section">
          <h2>The games</h2>
          <div className="dp5-games">
            {GAMES.map((game) => (
              <article className="dp5-game" key={game.winner}>
                <div className="dp5-score">
                  <div className="dp5-side dp5-win">
                    <span>{game.winner}</span>
                    <span className="dp5-pts">{game.winnerPoints.toFixed(2)}</span>
                  </div>
                  <div className="dp5-side">
                    <span>{game.loser}</span>
                    <span className="dp5-pts">{game.loserPoints.toFixed(2)}</span>
                  </div>
                </div>
                <div className="dp5-game-copy">
                  <h3>{game.headline}</h3>
                  <p>{game.paragraphs[0]}</p>
                  <p>{game.paragraphs[1]}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="dp5-section">
          <h2>Week 5 hardware</h2>
          <div className="dp5-awards">
            {AWARDS.map((award) => (
              <div className="dp5-aw" key={award.label}>
                <span className="dp5-aw-k">{award.label}</span>
                <span className="dp5-aw-v">{award.value}</span>
                <span className="dp5-aw-w">{award.who}</span>
              </div>
            ))}
          </div>
          <p className="dp5-intro">
            Daniels (32.3), Love (25.3) and Brissett (24.8) all scored 24 or more on benches. Only
            Disturbance lost because of it, by 3.3.
          </p>
        </section>

        <section className="dp5-section">
          <h2>Power rankings for Week 6</h2>
          <p className="dp5-method">
            The index is 65% projected weekly points from here on (FantasyPros rest of season, byes
            removed) and 35% all-play, which is your record if you played every team every week. 50
            is league average. Schedule no longer counts, since everyone plays everyone once over the
            last nine weeks.
          </p>
          <div className="dp5-legend">
            <span><i />Midfield is 50, league average</span>
            <span>Small chart: weekly scores on one shared scale. Dashed line is this week&apos;s average, 103.9.</span>
          </div>
          <ol className="dp5-prs">
            {RANKINGS.slice(0, 5).map((entry, i) => (
              <RankingEntry entry={entry} rank={i + 1} key={entry.team} />
            ))}
            <li className="dp5-cliff" aria-label="Tier break">
              <span>19-point gap between 5th and 6th. No other gap is bigger than 5.2.</span>
            </li>
            {RANKINGS.slice(5).map((entry, i) => (
              <RankingEntry entry={entry} rank={i + 6} key={entry.team} />
            ))}
          </ol>
        </section>

        <section className="dp5-section">
          <h2>Week 6 slate</h2>
          <p className="dp5-intro">
            On bye: Cincinnati, Detroit, Miami and Minnesota. JJJ loses the most. step-substation
            loses nobody.
          </p>
          <ul className="dp5-wk6">
            {WEEK_6.map((game) => (
              <li key={game.home}>
                <div className="dp5-m6">
                  <span>{game.home}</span>
                  <i>vs</i>
                  <span>{game.away}</span>
                </div>
                <p>{game.note}</p>
              </li>
            ))}
          </ul>
        </section>

        <footer className="dp5-footer">
          <span>League data: ESPN, league 1683729, pulled Oct 13. Half PPR, no K or D/ST.</span>
          <span>Game notes: Pitcher List &quot;What We Saw,&quot; NFL.com, PFF and ProFootballTalk.</span>
          <span>Projections: FantasyPros, Oct 13. The index may move a point or two once more experts update.</span>
        </footer>
      </div>
    </article>
  )
}
