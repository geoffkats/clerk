# -*- coding: utf-8 -*-
"""Payment query tools with guardrails and approval gates.

Supports M-Pesa, Paystack, MTN MoMo, and other African payment providers.
Designed for Uganda operations (UGX currency).
Includes security checks, guardrails, and approval workflows for sensitive operations.
"""

from enum import Enum
from typing import Optional, Dict, Any, List
from datetime import datetime, timedelta
from pydantic import BaseModel, Field


class PaymentRiskLevel(str, Enum):
    """Risk level classification for payment operations."""
    LOW = "low"           # Query operations, small amounts (<KES 1000)
    MEDIUM = "medium"     # Medium amounts (KES 1k-50k), routine operations
    HIGH = "high"         # Large amounts (>KES 50k), refunds, reversals, disbursements
    CRITICAL = "critical" # Bulk operations, batch refunds, system changes


class PaymentProvider(str, Enum):
    """Supported payment providers."""
    MPESA = "mpesa"
    PAYSTACK = "paystack"
    MTN_MOMO = "mtn_momo"
    FLUTTERWAVE = "flutterwave"
    CHIPPER_CASH = "chipper"


class PaymentQueryType(str, Enum):
    """Types of payment queries available."""
    # Low-risk queries (no approval needed)
    CHECK_TRANSACTION_STATUS = "check_status"
    GET_TRANSACTION_HISTORY = "get_history"
    GET_ACCOUNT_BALANCE = "get_balance"
    
    # Medium-risk queries (might need approval)
    LIST_RECENT_TRANSACTIONS = "list_recent"
    EXPORT_REPORT = "export_report"
    
    # High-risk operations (requires approval)
    PROCESS_REFUND = "process_refund"
    REVERSE_TRANSACTION = "reverse_transaction"
    INITIATE_DISBURSEMENT = "initiate_disbursement"
    BATCH_PAYMENT = "batch_payment"


class PaymentQuery(BaseModel):
    """Payment query request with guardrails."""
    
    query_type: PaymentQueryType
    provider: PaymentProvider
    
    # Query parameters
    transaction_id: Optional[str] = None
    account_id: Optional[str] = None
    phone_number: Optional[str] = None
    amount: Optional[float] = None
    currency: str = "UGX"  # Uganda Shilling
    
    # Time range for queries
    start_date: Optional[str] = None  # ISO format: YYYY-MM-DD
    end_date: Optional[str] = None
    
    # Additional metadata
    reference: Optional[str] = None
    description: Optional[str] = None
    
    def get_risk_level(self) -> PaymentRiskLevel:
        """Classify risk level for this query."""
        if self.query_type in [
            PaymentQueryType.CHECK_TRANSACTION_STATUS,
            PaymentQueryType.GET_ACCOUNT_BALANCE,
            PaymentQueryType.GET_TRANSACTION_HISTORY,
        ]:
            # Low-risk read operations
            return PaymentRiskLevel.LOW
        
        if self.query_type in [PaymentQueryType.LIST_RECENT_TRANSACTIONS]:
            # Medium-risk queries
            if self.amount and self.amount > 500_000:  # UGX 500k
                return PaymentRiskLevel.HIGH
            return PaymentRiskLevel.MEDIUM
        
        # High-risk write operations (refund, reversal, disbursement)
        if self.query_type in [
            PaymentQueryType.PROCESS_REFUND,
            PaymentQueryType.REVERSE_TRANSACTION,
            PaymentQueryType.INITIATE_DISBURSEMENT,
        ]:
            if self.amount and self.amount > 1_000_000:  # UGX 1M
                return PaymentRiskLevel.CRITICAL
            return PaymentRiskLevel.HIGH
        
        # Batch operations are always high/critical
        if self.query_type == PaymentQueryType.BATCH_PAYMENT:
            return PaymentRiskLevel.CRITICAL
        
        return PaymentRiskLevel.MEDIUM
    
    def validate_guardrails(self) -> tuple[bool, Optional[str]]:
        """Validate query against security guardrails.
        
        Returns:
            (is_valid, error_message)
        """
        # Amount validation
        if self.amount and self.amount < 0:
            return False, "Amount cannot be negative"
        
        if self.amount and self.amount > 5_000_000:
            return False, "Amount exceeds maximum limit (UGX 5,000,000 per transaction)"
        
        # Refund validation
        if self.query_type == PaymentQueryType.PROCESS_REFUND:
            if not self.transaction_id:
                return False, "Transaction ID required for refund"
            if not self.amount:
                return False, "Refund amount required"
        
        # Disbursement validation
        if self.query_type == PaymentQueryType.INITIATE_DISBURSEMENT:
            if not self.phone_number:
                return False, "Phone number required for disbursement"
            if not self.amount:
                return False, "Disbursement amount required"
            if self.amount < 500:
                return False, "Minimum disbursement is UGX 500"
        
        # Time range validation
        if self.start_date and self.end_date:
            try:
                start = datetime.fromisoformat(self.start_date)
                end = datetime.fromisoformat(self.end_date)
                if (end - start).days > 90:
                    return False, "Query date range cannot exceed 90 days"
            except ValueError:
                return False, "Invalid date format (use YYYY-MM-DD)"
        
        return True, None


class PaymentApprovalRequest(BaseModel):
    """Request for payment operation approval."""
    
    request_id: str = Field(default_factory=lambda: datetime.now().isoformat())
    query: PaymentQuery
    risk_level: PaymentRiskLevel
    user_id: str
    requester_email: str
    reason: Optional[str] = None
    
    # Approval tracking
    status: str = "pending"  # pending, approved, rejected, cancelled
    approved_by: Optional[str] = None
    approval_timestamp: Optional[str] = None
    rejection_reason: Optional[str] = None
    
    # Meta
    created_at: str = Field(default_factory=lambda: datetime.now().isoformat())
    expires_at: str = Field(
        default_factory=lambda: (datetime.now() + timedelta(hours=1)).isoformat()
    )
    
    def is_expired(self) -> bool:
        """Check if approval request has expired (1 hour TTL)."""
        try:
            expires = datetime.fromisoformat(self.expires_at)
            return datetime.now() > expires
        except (ValueError, TypeError):
            return False


class PaymentQueryResult(BaseModel):
    """Result of a payment query."""
    
    success: bool
    query_id: str
    query_type: PaymentQueryType
    provider: PaymentProvider
    
    # Result data
    data: Dict[str, Any] = Field(default_factory=dict)
    
    # Error handling
    error: Optional[str] = None
    error_code: Optional[str] = None
    
    # Metadata
    timestamp: str = Field(default_factory=lambda: datetime.now().isoformat())
    execution_time_ms: float = 0.0
    
    # Approval info (if approvalwas required)
    required_approval: bool = False
    approval_request_id: Optional[str] = None


# Guardrail rules
DAILY_TRANSACTION_LIMIT = {
    PaymentRiskLevel.LOW: 1_000_000,        # Unlimited reads
    PaymentRiskLevel.MEDIUM: 500_000,
    PaymentRiskLevel.HIGH: 100_000,
    PaymentRiskLevel.CRITICAL: 50_000,
}

RATE_LIMITS = {
    PaymentQueryType.CHECK_TRANSACTION_STATUS: 60,  # 60 per minute
    PaymentQueryType.GET_ACCOUNT_BALANCE: 30,       # 30 per minute
    PaymentQueryType.GET_TRANSACTION_HISTORY: 10,   # 10 per minute
    PaymentQueryType.PROCESS_REFUND: 2,             # 2 per minute (rare)
    PaymentQueryType.INITIATE_DISBURSEMENT: 1,      # 1 per minute (critical)
}

APPROVAL_REQUIRED_FOR = [
    PaymentRiskLevel.HIGH,
    PaymentRiskLevel.CRITICAL,
]

AUDIT_RETENTION_DAYS = 90
