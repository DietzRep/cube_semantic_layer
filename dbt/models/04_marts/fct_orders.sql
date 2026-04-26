SELECT
    order_id,
    customer_id,
    supplier_id,
    product_id,
    order_date,
    order_month,
    order_status,
    net_revenue,
    gross_revenue,
    is_on_time,
    delay_days
FROM {{ ref('core_orders') }}
