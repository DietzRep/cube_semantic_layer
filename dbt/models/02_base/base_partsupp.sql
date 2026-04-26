SELECT
    ps_partkey    AS product_id,
    ps_suppkey    AS supplier_id,
    ps_supplycost AS supply_cost
FROM {{ ref('raw_partsupp') }}
