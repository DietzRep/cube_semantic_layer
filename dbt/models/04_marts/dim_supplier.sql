SELECT
    s.supplier_id,
    s.supplier_name,
    s.account_balance,
    n.nation_name
FROM {{ ref('base_supplier') }} s
JOIN {{ ref('base_nation') }}   n ON s.nation_id = n.nation_id