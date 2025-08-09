from flask import Blueprint, request, jsonify, current_app
from datetime import datetime
import stripe
from bson import ObjectId
from flask_app.models.subscription import Subscription
import json
import os

# Initialize Stripe from environment
stripe.api_key = os.environ.get('STRIPE_SECRET_KEY')

stripe_bp = Blueprint('stripe', __name__)

# Pricing configuration (derived from homepage)
PRICING_PLANS = {
    'pro': {
        'monthly': {
            'amount': 2000,  # $20.00 in cents
            'currency': 'usd',
            'interval': 'month'
        },
        'yearly': {
            'amount': 1920,  # $19.20 per month billed yearly
            'currency': 'usd',
            'interval': 'year'
        }
    },
    'enterprise': {
        'monthly': {
            'amount': 2500,  # $25.00 in cents
            'currency': 'usd',
            'interval': 'month'
        },
        'yearly': {
            'amount': 2400,  # $24.00 per month billed yearly
            'currency': 'usd',
            'interval': 'year'
        }
    },
    'max': {
        'monthly': {
            'amount': 10000,  # $100.00 in cents
            'currency': 'usd',
            'interval': 'month'
        },
        'yearly': {
            'amount': 8000,  # $80.00 per month billed yearly (20% discount)
            'currency': 'usd',
            'interval': 'year'
        }
    },
    'ultra': {
        'monthly': {
            'amount': 20000,  # $200.00 in cents
            'currency': 'usd',
            'interval': 'month'
        },
        'yearly': {
            'amount': 16000,  # $160.00 per month billed yearly (20% discount)
            'currency': 'usd',
            'interval': 'year'
        }
    }
}

@stripe_bp.route('/create-checkout-session', methods=['POST'])
def create_checkout_session():
    """Create a Stripe checkout session for subscription"""
    try:
        data = request.get_json()
        user_email = data.get('email')
        plan_type = data.get('plan_type')  # 'pro', 'enterprise', 'max', or 'ultra'
        billing_cycle = data.get('billing_cycle')  # 'monthly' or 'yearly'
        
        if not user_email or not plan_type or not billing_cycle:
            return jsonify({'error': 'Missing required fields'}), 400
        
        if plan_type not in PRICING_PLANS or billing_cycle not in PRICING_PLANS[plan_type]:
            return jsonify({'error': 'Invalid plan or billing cycle'}), 400
        
        # Get price configuration
        price_config = PRICING_PLANS[plan_type][billing_cycle]
        
        # Create or get customer
        customers = stripe.Customer.list(email=user_email)
        if customers.data:
            customer = customers.data[0]
        else:
            customer = stripe.Customer.create(
                email=user_email,
                metadata={'plan_type': plan_type, 'billing_cycle': billing_cycle}
            )
        
        # Prefer app-configured key if available
        stripe.api_key = current_app.config.get('STRIPE_SECRET_KEY') or stripe.api_key

        # Create checkout session using price_data to avoid needing predefined Price IDs
        session = stripe.checkout.Session.create(
            customer=customer.id,
            payment_method_types=['card'],
            line_items=[{
                'price_data': {
                    'currency': price_config['currency'],
                    'product_data': {
                        'name': f"{plan_type.capitalize()} Plan ({billing_cycle})",
                    },
                    'unit_amount': price_config['amount'],
                    'recurring': {
                        'interval': price_config['interval']
                    }
                },
                'quantity': 1,
            }],
            mode='subscription',
            success_url=f"{current_app.config.get('FRONTEND_URL', os.environ.get('FRONTEND_URL', 'http://localhost:3000'))}/payment/success?session_id={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"{current_app.config.get('FRONTEND_URL', os.environ.get('FRONTEND_URL', 'http://localhost:3000'))}/payment/cancel",
            metadata={
                'user_email': user_email,
                'plan_type': plan_type,
                'billing_cycle': billing_cycle
            }
        )
        
        return jsonify({
            'session_id': session.id,
            'url': session.url
        })
        
    except Exception as e:
        current_app.logger.error(f"Error creating checkout session: {str(e)}")
        return jsonify({'error': 'Failed to create checkout session'}), 500

@stripe_bp.route('/webhook', methods=['POST'])
def webhook():
    """Handle Stripe webhooks"""
    try:
        payload = request.get_data(as_text=True)
        sig_header = request.headers.get('Stripe-Signature')
        
        # For local/dev without verifying signature
        event = stripe.Event.construct_from(json.loads(payload), stripe.api_key)
        
        if event.type == 'checkout.session.completed':
            session = event.data.object
            handle_checkout_completed(session)
        elif event.type == 'customer.subscription.updated':
            subscription = event.data.object
            handle_subscription_updated(subscription)
        elif event.type == 'customer.subscription.deleted':
            subscription = event.data.object
            handle_subscription_deleted(subscription)
        
        return jsonify({'status': 'success'}), 200
        
    except Exception as e:
        current_app.logger.error(f"Webhook error: {str(e)}")
        return jsonify({'error': 'Webhook processing failed'}), 400

def handle_checkout_completed(session):
    """Handle successful checkout completion"""
    try:
        user_email = session.metadata.get('user_email')
        plan_type = session.metadata.get('plan_type')
        billing_cycle = session.metadata.get('billing_cycle')
        
        # Get subscription details from Stripe
        subscription = stripe.Subscription.retrieve(session.subscription)
        
        # Create subscription record in database
        subscription_data = {
            'user_id': user_email,  # Using email as user_id for now
            'stripe_customer_id': session.customer,
            'stripe_subscription_id': session.subscription,
            'plan_type': plan_type,
            'billing_cycle': billing_cycle,
            'status': subscription.status,
            'current_period_start': datetime.fromtimestamp(subscription.current_period_start),
            'current_period_end': datetime.fromtimestamp(subscription.current_period_end),
            'cancel_at_period_end': subscription.cancel_at_period_end,
            'created_at': datetime.utcnow(),
            'updated_at': datetime.utcnow(),
        }
        
        # Save to database
        db = current_app.config['MONGO_DB']
        db.subscriptions.update_one(
            {'stripe_subscription_id': session.subscription},
            {'$set': subscription_data},
            upsert=True
        )
        
        current_app.logger.info(f"Subscription created/updated for user {user_email}")
        
    except Exception as e:
        current_app.logger.error(f"Error handling checkout completion: {str(e)}")

def handle_subscription_updated(subscription):
    """Handle subscription updates"""
    try:
        db = current_app.config['MONGO_DB']
        
        # Update subscription in database
        update_data = {
            'status': subscription.status,
            'current_period_start': datetime.fromtimestamp(subscription.current_period_start),
            'current_period_end': datetime.fromtimestamp(subscription.current_period_end),
            'cancel_at_period_end': subscription.cancel_at_period_end,
            'updated_at': datetime.utcnow()
        }
        
        db.subscriptions.update_one(
            {'stripe_subscription_id': subscription.id},
            {'$set': update_data}
        )
        
        current_app.logger.info(f"Subscription updated: {subscription.id}")
        
    except Exception as e:
        current_app.logger.error(f"Error handling subscription update: {str(e)}")

def handle_subscription_deleted(subscription):
    """Handle subscription deletion"""
    try:
        db = current_app.config['MONGO_DB']
        
        # Update subscription status in database
        db.subscriptions.update_one(
            {'stripe_subscription_id': subscription.id},
            {'$set': {
                'status': 'canceled',
                'updated_at': datetime.utcnow()
            }}
        )
        
        current_app.logger.info(f"Subscription canceled: {subscription.id}")
        
    except Exception as e:
        current_app.logger.error(f"Error handling subscription deletion: {str(e)}")

@stripe_bp.route('/subscription/<user_email>', methods=['GET'])
def get_user_subscription(user_email):
    """Get user's current subscription"""
    try:
        db = current_app.config['MONGO_DB']
        
        # Find active subscription for user
        subscription_data = db.subscriptions.find_one({
            'user_id': user_email,
            'status': {'$in': ['active', 'trialing']}
        })
        
        if subscription_data:
            # Convert ObjectId to string for JSON
            if '_id' in subscription_data and isinstance(subscription_data['_id'], ObjectId):
                subscription_data['_id'] = str(subscription_data['_id'])
            
            return jsonify({
                'has_subscription': True,
                'subscription': subscription_data,
                'features': Subscription.from_dict(subscription_data).get_plan_features()
            })
        else:
            return jsonify({
                'has_subscription': False,
                'subscription': None,
                'features': {
                    'presentations_limit': 5,  # Free plan limit
                    'ai_agents': 'basic',
                    'templates': 'standard',
                    'support': 'community',
                    'export_formats': ['pdf'],
                    'custom_branding': False,
                    'analytics': False,
                    'team_collaboration': False
                }
            })
            
    except Exception as e:
        current_app.logger.error(f"Error getting user subscription: {str(e)}")
        return jsonify({'error': 'Failed to get subscription'}), 500

@stripe_bp.route('/cancel-subscription', methods=['POST'])
def cancel_subscription():
    """Cancel user's subscription"""
    try:
        data = request.get_json()
        user_email = data.get('email')
        
        if not user_email:
            return jsonify({'error': 'Missing user email'}), 400
        
        db = current_app.config['MONGO_DB']
        
        # Find user's subscription
        subscription_data = db.subscriptions.find_one({
            'user_id': user_email,
            'status': {'$in': ['active', 'trialing']}
        })
        
        if not subscription_data:
            return jsonify({'error': 'No active subscription found'}), 404
        
        # Use app-configured key if available before Stripe call
        stripe.api_key = current_app.config.get('STRIPE_SECRET_KEY') or stripe.api_key

        # Cancel subscription in Stripe
        stripe_subscription = stripe.Subscription.modify(
            subscription_data['stripe_subscription_id'],
            cancel_at_period_end=True
        )
        
        # Update database
        db.subscriptions.update_one(
            {'_id': subscription_data['_id']},
            {'$set': {
                'cancel_at_period_end': True,
                'updated_at': datetime.utcnow()
            }}
        )
        
        return jsonify({
            'message': 'Subscription will be canceled at the end of the current period',
            'cancel_at': datetime.fromtimestamp(stripe_subscription.current_period_end).isoformat()
        })
        
    except Exception as e:
        current_app.logger.error(f"Error canceling subscription: {str(e)}")
        return jsonify({'error': 'Failed to cancel subscription'}), 500

@stripe_bp.route('/update-subscription', methods=['POST'])
def update_subscription():
    """Update user's subscription (upgrade/downgrade)"""
    try:
        data = request.get_json()
        user_email = data.get('email')
        new_plan_type = data.get('plan_type')
        new_billing_cycle = data.get('billing_cycle')
        
        if not user_email or not new_plan_type or not new_billing_cycle:
            return jsonify({'error': 'Missing required fields'}), 400
        
        db = current_app.config['MONGO_DB']
        
        # Find user's current subscription
        subscription_data = db.subscriptions.find_one({
            'user_id': user_email,
            'status': {'$in': ['active', 'trialing']}
        })
        
        if not subscription_data:
            return jsonify({'error': 'No active subscription found'}), 404
        
        if new_plan_type not in PRICING_PLANS or new_billing_cycle not in PRICING_PLANS[new_plan_type]:
            return jsonify({'error': 'Invalid plan or billing cycle'}), 400
        
        # Ensure API key is set from app config before Stripe calls
        stripe.api_key = current_app.config.get('STRIPE_SECRET_KEY') or stripe.api_key

        # Retrieve current subscription to get the item id
        current_sub = stripe.Subscription.retrieve(subscription_data['stripe_subscription_id'])
        current_item_id = current_sub['items']['data'][0]['id']
        price_config = PRICING_PLANS[new_plan_type][new_billing_cycle]

        # To change price without pre-created prices, we need a Price object. For demo, we'll create a Price on the fly.
        product = stripe.Product.create(name=f"{new_plan_type.capitalize()} Plan ({new_billing_cycle})")
        new_price = stripe.Price.create(
            unit_amount=price_config['amount'],
            currency=price_config['currency'],
            recurring={'interval': price_config['interval']},
            product=product.id
        )
        
        # Update subscription in Stripe
        updated_sub = stripe.Subscription.modify(
            subscription_data['stripe_subscription_id'],
            items=[{
                'id': current_item_id,
                'price': new_price.id,
            }],
            proration_behavior='create_prorations'
        )
        
        # Update database
        db.subscriptions.update_one(
            {'_id': subscription_data['_id']},
            {'$set': {
                'plan_type': new_plan_type,
                'billing_cycle': new_billing_cycle,
                'updated_at': datetime.utcnow(),
                'status': updated_sub.status
            }}
        )
        
        return jsonify({
            'message': 'Subscription updated successfully',
            'subscription': {
                'plan_type': new_plan_type,
                'billing_cycle': new_billing_cycle,
                'status': updated_sub.status
            }
        })
        
    except Exception as e:
        current_app.logger.error(f"Error updating subscription: {str(e)}")
        return jsonify({'error': 'Failed to update subscription'}), 500 