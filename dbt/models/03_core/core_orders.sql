SELECT
    o.order_id,
    o.customer_id,
    l.supplier_id,
    l.product_id,
    o.order_date,
    date_trunc('month', o.order_date)::date                  AS order_month,
    o.order_status,
    l.commit_date,
    l.receipt_date,

    -- Revenue
    l.extended_price * (1 - l.discount)                     AS net_revenue,
    l.extended_price                                         AS gross_revenue,

    -- Margin (requires supply_cost from partsupp)
    ps.supply_cost,
    (l.extended_price * (1 - l.discount))
        - (ps.supply_cost * l.quantity)                      AS gross_margin,
    ((l.extended_price * (1 - l.discount))
        - (ps.supply_cost * l.quantity))
        / nullif(l.extended_price * (1 - l.discount), 0)    AS margin_pct,

    -- Delivery performance
    (l.receipt_date <= l.commit_date)::boolean               AS is_on_time,
    greatest(0, datediff('day', l.commit_date, l.receipt_date)) AS delay_days

FROM {{ ref('base_orders') }}    o
LEFT JOIN {{ ref('base_lineitems') }} l  ON o.order_id = l.order_id
LEFT JOIN {{ ref('base_partsupp') }}  ps ON l.product_id = ps.product_id
                                       AND l.supplier_id = ps.supplier_id
