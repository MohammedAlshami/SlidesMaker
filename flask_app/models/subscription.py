from datetime import datetime
from typing import Optional, Dict, Any
from bson import ObjectId

class Subscription:
    """Model for user subscriptions"""
    
    def __init__(self, 
                 user_id: str,
                 stripe_customer_id: str,
                 stripe_subscription_id: str,
                 plan_type: str,  # 'pro' or 'enterprise'
                 billing_cycle: str,  # 'monthly' or 'yearly'
                 status: str,  # 'active', 'canceled', 'past_due', 'unpaid'
                 current_period_start: datetime,
                 current_period_end: datetime,
                 cancel_at_period_end: bool = False,
                 created_at: Optional[datetime] = None,
                 updated_at: Optional[datetime] = None,
                 _id: Optional[ObjectId] = None):
        
        self._id = _id or ObjectId()
        self.user_id = user_id
        self.stripe_customer_id = stripe_customer_id
        self.stripe_subscription_id = stripe_subscription_id
        self.plan_type = plan_type
        self.billing_cycle = billing_cycle
        self.status = status
        self.current_period_start = current_period_start
        self.current_period_end = current_period_end
        self.cancel_at_period_end = cancel_at_period_end
        self.created_at = created_at or datetime.utcnow()
        self.updated_at = updated_at or datetime.utcnow()
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert subscription to dictionary"""
        return {
            '_id': self._id,
            'user_id': self.user_id,
            'stripe_customer_id': self.stripe_customer_id,
            'stripe_subscription_id': self.stripe_subscription_id,
            'plan_type': self.plan_type,
            'billing_cycle': self.billing_cycle,
            'status': self.status,
            'current_period_start': self.current_period_start,
            'current_period_end': self.current_period_end,
            'cancel_at_period_end': self.cancel_at_period_end,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'Subscription':
        """Create subscription from dictionary"""
        return cls(
            _id=data.get('_id'),
            user_id=data['user_id'],
            stripe_customer_id=data['stripe_customer_id'],
            stripe_subscription_id=data['stripe_subscription_id'],
            plan_type=data['plan_type'],
            billing_cycle=data['billing_cycle'],
            status=data['status'],
            current_period_start=data['current_period_start'],
            current_period_end=data['current_period_end'],
            cancel_at_period_end=data.get('cancel_at_period_end', False),
            created_at=data.get('created_at'),
            updated_at=data.get('updated_at')
        )
    
    def is_active(self) -> bool:
        """Check if subscription is active"""
        return self.status in ['active', 'trialing']
    
    def is_canceled(self) -> bool:
        """Check if subscription is canceled"""
        return self.status in ['canceled', 'unpaid'] or self.cancel_at_period_end
    
    def get_plan_features(self) -> Dict[str, Any]:
        """Get features based on plan type"""
        features = {
            'pro': {
                'presentations_limit': -1,  # Unlimited
                'ai_agents': 'advanced',
                'templates': 'premium',
                'support': 'priority',
                'export_formats': ['pdf', 'powerpoint'],
                'custom_branding': True,
                'analytics': True,
                'team_collaboration': True
            },
            'enterprise': {
                'presentations_limit': -1,  # Unlimited
                'ai_agents': 'advanced',
                'templates': 'premium',
                'support': 'dedicated',
                'export_formats': ['pdf', 'powerpoint'],
                'custom_branding': True,
                'analytics': True,
                'team_collaboration': True,
                'unlimited_seats': True,
                'custom_ai_training': True,
                'sso_integration': True,
                'advanced_security': True,
                'custom_integrations': True,
                'on_premise_deployment': True
            }
        }
        return features.get(self.plan_type, {}) 