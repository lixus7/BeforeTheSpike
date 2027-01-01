# Before the Spike

An interactive replay of electricity price spikes in New South Wales, Australia.

**https://lixus7.github.io/BeforeTheSpike/**

The market operator, AEMO, publishes a price forecast every half hour. We draw our own forecast at the same moments. The page lets you move time and see which of the two shows a spike first. It covers June 2025 to November 2026, one day at a time.

- **Replay.** Drag time from 16 hours before a spike to the spike itself. The same forecasts can be seen as curves, as mountains or as a map.
- **Score.** Choose how early you want to know, and count the spikes and the false alarm days of both sides.
- **Every day.** A calendar of every day that can be replayed.
- **Tomorrow.** Stand on the afternoon before, mark the hours that look dangerous, and compare your guess with both forecasts.
- **Battery game.** Buy low, sell into the spike, and race two autopilots.
- **What if?** Take a real day, make it hotter or trip a power station, and watch the odds of a spike. It runs on a small set of rules in `js/toy.js`, which is not the model behind our forecast.
- **Trust it?** See which of AEMO's alarms came true, and whether a spike is over.
- **How it grew.** The version number at the top opens the history of our model since June 2026: what each version changed, how many of the same 61 spikes it sees, and how it would have drawn the same day.

The page is a static website without dependencies. To look at it on your own computer, start any static server in this folder.

```bash
python3 -m http.server 8000
```

Price and pre-dispatch data come from AEMO. This is a research demo. It is not affiliated with AEMO and is not financial advice. `LICENSES.txt` lists the data and the fonts with their terms.
