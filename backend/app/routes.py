import logging
import os
import re
from datetime import datetime, timezone

from flask import Blueprint, jsonify, request

from .database import db
from .models import Contact

logger = logging.getLogger(__name__)

api = Blueprint('api', __name__, url_prefix='/api')

VALID_SORT_FIELDS = {'first_name', 'last_name', 'email', 'phone', 'company', 'created_at'}


def validate_email(email: str) -> bool:
    if not email:
        return True
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None


@api.route('/health')
def health():
    return jsonify({
        'status': 'ok',
        'environment': os.environ.get('FLASK_ENV', 'development'),
        'timestamp': datetime.now(timezone.utc).isoformat(),
    })


@api.route('/contacts', methods=['GET'])
def get_contacts():
    try:
        search = request.args.get('search', '').strip()
        sort_by = request.args.get('sort_by', 'last_name')
        sort_order = request.args.get('sort_order', 'asc')

        if sort_by not in VALID_SORT_FIELDS:
            sort_by = 'last_name'
        if sort_order not in ('asc', 'desc'):
            sort_order = 'asc'

        query = Contact.query

        if search:
            like_term = f'%{search}%'
            query = query.filter(
                db.or_(
                    Contact.first_name.ilike(like_term),
                    Contact.last_name.ilike(like_term),
                    Contact.email.ilike(like_term),
                    Contact.phone.ilike(like_term),
                    Contact.company.ilike(like_term),
                )
            )

        sort_column = getattr(Contact, sort_by)
        if sort_order == 'desc':
            sort_column = sort_column.desc()
        query = query.order_by(sort_column)

        contacts = query.all()
        return jsonify({'contacts': [c.to_dict() for c in contacts], 'total': len(contacts)})
    except Exception as e:
        logger.error(f'Error fetching contacts: {e}')
        return jsonify({'error': 'Failed to fetch contacts'}), 500


@api.route('/contacts/<int:contact_id>', methods=['GET'])
def get_contact(contact_id: int):
    try:
        contact = db.session.get(Contact, contact_id)
        if not contact:
            return jsonify({'error': 'Contact not found'}), 404
        return jsonify(contact.to_dict())
    except Exception as e:
        logger.error(f'Error fetching contact {contact_id}: {e}')
        return jsonify({'error': 'Failed to fetch contact'}), 500


@api.route('/contacts', methods=['POST'])
def create_contact():
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'Request body is required'}), 400

        first_name = (data.get('first_name') or '').strip()
        last_name = (data.get('last_name') or '').strip()

        if not first_name or not last_name:
            return jsonify({'error': 'first_name and last_name are required'}), 400

        email = (data.get('email') or '').strip() or None
        if email and not validate_email(email):
            return jsonify({'error': 'Invalid email format'}), 400

        contact = Contact(
            first_name=first_name,
            last_name=last_name,
            email=email,
            phone=(data.get('phone') or '').strip() or None,
            company=(data.get('company') or '').strip() or None,
            notes=(data.get('notes') or '').strip() or None,
        )
        db.session.add(contact)
        db.session.commit()

        logger.info(f'Created contact: {contact}')
        return jsonify(contact.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        logger.error(f'Error creating contact: {e}')
        return jsonify({'error': 'Failed to create contact'}), 500


@api.route('/contacts/<int:contact_id>', methods=['PUT'])
def update_contact(contact_id: int):
    try:
        contact = db.session.get(Contact, contact_id)
        if not contact:
            return jsonify({'error': 'Contact not found'}), 404

        data = request.get_json()
        if not data:
            return jsonify({'error': 'Request body is required'}), 400

        if 'first_name' in data:
            first_name = (data['first_name'] or '').strip()
            if not first_name:
                return jsonify({'error': 'first_name cannot be empty'}), 400
            contact.first_name = first_name

        if 'last_name' in data:
            last_name = (data['last_name'] or '').strip()
            if not last_name:
                return jsonify({'error': 'last_name cannot be empty'}), 400
            contact.last_name = last_name

        if 'email' in data:
            email = (data['email'] or '').strip() or None
            if email and not validate_email(email):
                return jsonify({'error': 'Invalid email format'}), 400
            contact.email = email

        if 'phone' in data:
            contact.phone = (data['phone'] or '').strip() or None
        if 'company' in data:
            contact.company = (data['company'] or '').strip() or None
        if 'notes' in data:
            contact.notes = (data['notes'] or '').strip() or None

        contact.updated_at = datetime.now(timezone.utc)
        db.session.commit()

        logger.info(f'Updated contact: {contact}')
        return jsonify(contact.to_dict())
    except Exception as e:
        db.session.rollback()
        logger.error(f'Error updating contact {contact_id}: {e}')
        return jsonify({'error': 'Failed to update contact'}), 500


@api.route('/contacts/<int:contact_id>', methods=['DELETE'])
def delete_contact(contact_id: int):
    try:
        contact = db.session.get(Contact, contact_id)
        if not contact:
            return jsonify({'error': 'Contact not found'}), 404

        db.session.delete(contact)
        db.session.commit()

        logger.info(f'Deleted contact {contact_id}')
        return jsonify({'message': 'Contact deleted', 'id': contact_id})
    except Exception as e:
        db.session.rollback()
        logger.error(f'Error deleting contact {contact_id}: {e}')
        return jsonify({'error': 'Failed to delete contact'}), 500
