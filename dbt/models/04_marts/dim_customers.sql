SELECT
    customer_id,
    customer_name,
    nation_name,
    market_segment
FROM {{ ref('core_customers') }}
