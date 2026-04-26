SELECT
    o_orderkey    AS order_id,
    o_custkey     AS customer_id,
    o_totalprice  AS total_price,
    (o_orderdate + INTERVAL 10957 DAYS)::DATE AS order_date, -- add 30 years to convert from TPC-H's date format
    o_orderstatus AS order_status
FROM {{ ref('raw_orders') }}
