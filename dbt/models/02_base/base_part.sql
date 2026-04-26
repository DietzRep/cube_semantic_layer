SELECT
    p_partkey    AS product_id,
    p_name       AS product_name,
    p_mfgr       AS manufacturer,
    p_brand      AS brand,
    p_type       AS product_type,
    p_retailprice AS retail_price
FROM {{ ref('raw_part') }}
