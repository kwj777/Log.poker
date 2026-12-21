/**
 * /gambling-log: keeping the record the IRS describes, and nothing more.
 *
 * This page is about record keeping. It says what the IRS publications ask a
 * gambler to write down and points at them, and it does not tell anybody what
 * to deduct, how to file, or what they owe. Every claim about the rules is
 * attributed to the IRS page it comes from, so a reader checks the source
 * rather than trusting a poker site with their taxes.
 */
import { next } from './kit.mjs';

export const IRS = {
  pub529: 'https://www.irs.gov/publications/p529',
  pub525: 'https://www.irs.gov/publications/p525',
  topic419: 'https://www.irs.gov/taxtopics/tc419',
};

/** What the diary should hold, beside where each item lives in Log. */
const DIARY = [
  ['The date and type of each wager or session', 'Started, Ended, Format, Game and Stakes'],
  ['The name and address or location of the place', 'Venue, with the address in Notes if you want it there'],
  ['The names of other people present with you', 'Notes'],
  ['The amount you won or lost', 'Buy-in (rebuys included), Fee and Cash-out'],
];

export const gamblingLog = {
  slug: '/gambling-log',
  title: 'Gambling Log for Taxes: What to Record for Each Poker Session',
  description:
    'What the IRS asks gamblers to record for each session, from Publication 529, and a free gambling log that keeps it as you play. Record keeping, not tax advice.',
  updated: '2026-12-21',
  answer: `IRS Publication 529 says to keep an accurate diary of gambling winnings
          and losses: the date and type of each session, where you played, who
          was with you, and what you won or lost, backed by documents such as
          Forms W-2G. Write each session down the day you play it. This is
          record keeping, not tax advice.`,
  body: `      <header>
        <p class="eyebrow">Observe</p>
        <h1>A gambling log for taxes</h1>
        <p class="lede">
          If you play poker in the United States, the IRS expects your
          winnings on your return and expects you to be able to back up any
          losses you claim. The backup is a record kept as you go. This page
          is about that record, what goes in it and how to keep it without
          effort.
        </p>
      </header>

      <section>
        <div class="note">
          <p>
            This is about keeping records, not tax advice. We are not tax
            professionals, and the rules change. For what to report and what
            you can deduct, read the IRS pages linked below, or ask a tax
            professional.
          </p>
        </div>
      </section>

      <section>
        <h2>What does the IRS ask you to record?</h2>
        <p>
          <a href="${IRS.pub529}">IRS Publication 529</a>, in its section on
          gambling losses, says to keep an accurate diary or similar record of
          your gambling winnings and losses, and lists what it should hold.
          Here is that list, beside where each item lives in Log:
        </p>
        <div class="scroll">
          <table>
            <thead>
              <tr><th scope="col">The diary should show</th><th scope="col">In Log's export</th></tr>
            </thead>
            <tbody>
${DIARY.map(
  ([asks, field]) => `              <tr>
                <td class="text">${asks}</td>
                <td class="text">${field}</td>
              </tr>`,
).join('\n')}
            </tbody>
          </table>
        </div>
        <p>
          The same publication says to keep documents that back the diary up,
          such as Forms W-2G, wagering tickets, canceled checks, credit
          records, bank withdrawals, and statements of actual winnings or
          payment slips from the casino or card room. A log is the record; the
          receipts are the evidence for it.
        </p>
      </section>

      <section>
        <h2>How are gambling winnings and losses treated?</h2>
        <p>
          <a href="${IRS.topic419}">IRS Topic 419, Gambling income and losses</a>,
          is the short version. Gambling winnings are taxable income, whether
          or not you receive a Form W-2G. Losses can only be deducted if you
          itemize, and only up to the amount of your winnings. For tax years
          starting in 2026, a 2025 change to the law limits the deduction to
          90% of losses; check the current Publication 529 for the year you are
          filing. Winnings themselves are covered in
          <a href="${IRS.pub525}">Publication 525</a>.
        </p>
        <p>
          None of that is something a log can decide for you. What a log does
          is make sure that whatever you and your preparer decide, the numbers
          behind it are written down session by session rather than
          reconstructed from memory in April.
        </p>
      </section>

      <section>
        <h2>How do you keep a gambling log without effort?</h2>
        <ul>
          <li>
            <strong>Write each session down the day you play it.</strong> A
            record made at the time is worth more than one rebuilt later, and
            it is easier.
          </li>
          <li>
            <strong>Record the session, not just the result.</strong> Buy-in,
            rebuys, and cash-out, not just "won 150". The total in and the total
            out are both part of the record.
          </li>
          <li>
            <strong>Keep the losing nights.</strong> The record is only useful
            if it is complete.
          </li>
          <li>
            <strong>Export it once a year</strong> and keep the file with your
            tax papers.
          </li>
        </ul>
        <p>
          A spreadsheet does this fine:
          <a href="/spreadsheet">the free poker results spreadsheet</a> has the
          columns above. An app does it faster.
        </p>
      </section>

      <section>
        <h2>How does Log's export cover it?</h2>
        <p>
          Log records each session with its date and times, the game and
          stakes, the venue, every rebuy, and the cash-out, with notes for
          anything else. Settings, then Export, then Sessions writes it all out
          as one spreadsheet, one row a session, which you can hand to a
          preparer or keep with your return. It is your record on your device;
          nothing is sent to anybody unless you send it.
        </p>
      </section>

${next({
  verb: 'Observe',
  name: 'Log',
  href: '/app/',
  what:
    'A session in under ten seconds, with the venue, the buy-ins, the cash-out and notes, and a spreadsheet export whenever you need it. Free, offline and with no account.',
})}
`,
};
