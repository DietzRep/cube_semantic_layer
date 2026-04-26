SELECT
    l_orderkey      AS order_id,
    l_suppkey       AS supplier_id,
    l_partkey       AS product_id,
    l_quantity      AS quantity,
    l_extendedprice AS extended_price,
    l_discount      AS discount,
    l_tax           AS tax,
    (l_commitdate + INTERVAL 10957 DAYS)::DATE  AS commit_date,
    (l_receiptdate + INTERVAL 10957 DAYS)::DATE AS receipt_date
FROM {{ ref('raw_lineitems') }}
