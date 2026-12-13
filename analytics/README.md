# Discovery analytics and recommender evaluation

This project connects product instrumentation to SQL reporting and an offline model comparison. The question is whether film-taste signals predict a Like among profiles people actually see and respond to.

```mermaid
flowchart LR
    A[Recommendation served] --> B[Card displayed]
    B --> C[Like or pass saved]
    C --> D[Private PostgreSQL exposure table]
    D --> E[SQL funnel, retention, exposure concentration]
    D --> F[Point-in-time model evaluation]
```

## Try the portfolio demo

```sh
python3 analytics/evaluate.py
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s analytics
```

The first command uses a fixed seed to simulate 1,200 responses. The version below uses 833 training responses and 308 holdout responses after excluding delayed training labels and repeated pairs. These are **synthetic pipeline checks**, with labels generated from film and genre features.

| Model | Synthetic ROC AUC | Synthetic average precision |
| --- | ---: | ---: |
| Equal movie and genre overlap | 0.788 | 0.684 |
| Weighted ranked films and genres | 0.729 | 0.652 |
| Logistic regression | 0.876 | 0.871 |

## Measurement contract

In **Discovery measurement**, a tester can opt in independently of discovery visibility. An exposure is recorded only when both accounts have opted in. The database records numeric overlap at serve time using the profiles available then. It keeps one exposure per directed pair and replaces an unshown exposure after one day. Opting out, deleting a saved profile, or revoking beta membership removes associated measurement rows. The internal tables store the IDs needed for consent enforcement and attribution. They contain no emails, film titles, profile names, prompts, or report contents.

| Event | Definition |
| --- | --- |
| Served | The app asks the database to record the eligible card selected for the viewer. Refreshes reuse that exposed pair. |
| Displayed | At least half the card intersects the viewport in a visible tab within one day of serving, or the viewer submits Like or Pass from that card. Registration is idempotent. |
| Responded | A persisted Like or Pass occurs within seven days of the first confirmed display. A database trigger attributes the decision in the same transaction. |
| Matched exposure | An attributed Like becomes mutual within seven days of the response. Two attributed exposures can belong to the same match. |

Apply the [analytics migration](../supabase/migrations/20261213120000_discovery_analytics.sql) to a test project after the Discovery migration. Use the SQL Editor as a project operator to query the private views. [SQL verification](../supabase/tests/discovery_analytics.sql)

```sql
select * from reelationship_analytics.daily_discovery_funnel order by served_day desc;
select * from reelationship_analytics.discovery_cohort_retention order by cohort_week desc;
select * from reelationship_analytics.weekly_exposure_concentration order by week desc;
```

The funnel groups by UTC serve date and measures Likes among explicit responses. Recent cohorts can still accumulate outcomes. Compare fully observed serve dates after allowing one day to display and seven days each for response and mutual match. Retention measures whether viewers see another first-measured card the following calendar week. It does not capture general site visits or repeated displays of the same card. Exposure concentration uses a window rank to compute the impression share of the most-shown tenth of candidates. Cohorts below five measured viewers and weeks with fewer than ten displayed cards are omitted from the respective reports.

## Evaluate private beta data

Run the [evaluation export query](export_evaluation.sql) as a project operator and save the results as a CSV. Keep the file private and use the ignored `analytics/private/` directory for local analysis. The export uses UTC timestamps and a per-export pair key and contains no account IDs. Only impressions at least seven days old are exported.

```sh
python3 analytics/evaluate.py --csv analytics/private/discovery_responses.csv
```

Training uses the earliest responses and excludes labels that had not arrived by the holdout start. The later holdout excludes pairs seen in the earlier data, including the reciprocal direction. Both baselines use stored, point-in-time features. Logistic regression learns weights for film overlap, ranked film overlap, genre overlap, and a separate indicator for whether genre overlap was available. Compare ROC AUC and average precision alongside sample sizes and the holdout like rate. A dated split tests later pairs, which can include people already seen in training.

The export reflects the current weighted serving policy and only records labels for explicit responses. These comparisons cannot establish how a different ranking policy would perform, how a non-responder would have reacted, or whether a recommendation predicts romantic compatibility. The learned model stays offline until enough beta data is available to design a controlled experiment.

## Portfolio summary

Built a consent-based recommendation analytics pipeline in PostgreSQL and Python. Defined exposure and response events, wrote SQL funnel and retention reports, and benchmarked two ranking baselines against logistic regression with a chronological holdout that excludes reciprocal-pair leakage.
