def payment_data(payment):
    return {
        "id": payment.pk,
        "order_id": payment.order_id,
        "amount_irr": payment.amount_irr,
        "status": payment.status,
        "checkout_url": payment.checkout_url,
        "created_at": payment.created_at.isoformat(),
    }
