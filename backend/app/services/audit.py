from sqlalchemy.orm import Session
from app.models.operations import AdminAuditLog, NotificationLog
from app.models.order import Order
from app.models.user import User


def log_admin_action(
    db: Session,
    admin_user: User,
    action: str,
    target_type: str,
    target_id: str,
    details: str = "",
) -> None:
    db.add(
        AdminAuditLog(
            admin_uid=admin_user.uid,
            admin_email=admin_user.email,
            action=action,
            target_type=target_type,
            target_id=str(target_id),
            details=details[:500],
        )
    )


def dispatch_order_notification(
    db: Session,
    order: Order,
    event_type: str,
) -> None:
    """Record order notification dispatch hooks (ready for SMTP / SMS / WhatsApp provider keys)."""
    if order.customer_email:
        db.add(
            NotificationLog(
                order_number=order.order_number,
                channel="email",
                recipient=order.customer_email,
                event_type=event_type,
                status="dispatched_log",
            )
        )
    if order.customer_phone:
        db.add(
            NotificationLog(
                order_number=order.order_number,
                channel="sms",
                recipient=order.customer_phone,
                event_type=event_type,
                status="dispatched_log",
            )
        )
