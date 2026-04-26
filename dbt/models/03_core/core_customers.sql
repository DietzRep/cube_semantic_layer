{{ config(materialized='table') }}

SELECT
    c.customer_id,
    c.customer_name,
    c.market_segment,
    n.n_name AS nation_name
FROM {{ ref('base_customers') }} c
JOIN {{ ref('raw_nation') }}     n ON c.nation_id = n.n_nationkey
