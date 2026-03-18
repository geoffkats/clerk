# -*- coding: utf-8 -*-
"""Payment operations API endpoints.

Handles payment queries, approvals, and audit trails.
"""

from datetime import datetime, timedelta
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
from typing import List, Optional

from ...utils.payment_tools import (
    PaymentQuery,
    PaymentQueryType,
    PaymentProvider,
    PaymentRiskLevel,
    PaymentApprovalRequest,
    PaymentQueryResult,
)
from ...utils.payment_approval import get_approval_gate


class PaymentQueryRequest(BaseModel):
    """User request for payment query."""
    query_type: PaymentQueryType
    provider: PaymentProvider = PaymentProvider.MPESA
    transaction_id: Optional[str] = None
    phone_number: Optional[str] = None
    amount: Optional[float] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    reference: Optional[str] = None
    description: Optional[str] = None


class ApprovalRequestDTO(BaseModel):
    """DTO for approval requests (for frontend display)."""
    request_id: str
    query_type: str
    provider: str
    amount: Optional[float]
    user_email: str
    risk_level: str
    status: str
    created_at: str
    reason: Optional[str]


class ApprovalActionRequest(BaseModel):
    """Action request for approving/rejecting."""
    action: str = Field(..., description="'approve' or 'reject'")
    reason: Optional[str] = Field(None, description="Reason for rejection")
    approver_email: str


router = APIRouter(prefix="/payments", tags=["payments"])


@router.post("/query")
async def execute_payment_query(req: PaymentQueryRequest):
    """Execute a payment query with guardrails and approval gates."""
    
    # Create payment query object
    query = PaymentQuery(
        query_type=req.query_type,
        provider=req.provider,
        transaction_id=req.transaction_id,
        phone_number=req.phone_number,
        amount=req.amount,
        start_date=req.start_date,
        end_date=req.end_date,
        reference=req.reference,
        description=req.description,
    )
    
    # Validate guardrails
    is_valid, error = query.validate_guardrails()
    if not is_valid:
        raise HTTPException(status_code=400, detail=f"Guardrail violation: {error}")
    
    # Determine risk level
    risk_level = query.get_risk_level()
    
    # Check if approval is required
    approval_gate = get_approval_gate()
    requires_approval = approval_gate.requires_approval(risk_level)
    
    result = PaymentQueryResult(
        success=True,
        query_id=f"pq_{datetime.now().timestamp()}",
        query_type=req.query_type,
        provider=req.provider,
        required_approval=requires_approval,
    )
    
    if requires_approval:
        # Create approval request
        approval_req = PaymentApprovalRequest(
            query=query,
            risk_level=risk_level,
            user_id="system",
            requester_email="clerk@company",
            reason=req.description,
        )
        
        # Submit for approval
        result.approval_request_id = approval_gate.request_approval(approval_req)
        result.data = {
            "status": "pending_approval",
            "message": f"Operation requires {risk_level.value} approval",
            "approval_request_id": result.approval_request_id,
        }
    else:
        # Low-risk query, execute immediately
        result.data = {
            "status": "executed",
            "provider": req.provider.value,
            "query_type": req.query_type.value,
            "message": "Query executed successfully (demo)",
            # In production: actual MCP call would go here
        }
    
    return result


@router.get("/approvals/pending")
async def get_pending_approvals() -> List[ApprovalRequestDTO]:
    """Get all pending payment approvals."""
    approval_gate = get_approval_gate()
    pending = approval_gate.get_pending_requests()
    
    return [
        ApprovalRequestDTO(
            request_id=req.request_id,
            query_type=req.query.query_type.value,
            provider=req.query.provider.value,
            amount=req.query.amount,
            user_email=req.requester_email,
            risk_level=req.risk_level.value,
            status=req.status,
            created_at=req.created_at,
            reason=req.reason,
        )
        for req in pending
    ]


@router.post("/approvals/{request_id}/action")
async def process_approval_action(request_id: str, action: ApprovalActionRequest):
    """Approve or reject a payment operation."""
    approval_gate = get_approval_gate()
    request = approval_gate.get_request(request_id)
    
    if not request:
        raise HTTPException(status_code=404, detail="Approval request not found")
    
    if action.action == "approve":
        success = approval_gate.approve(
            request_id,
            "system",
            action.approver_email,
        )
        if not success:
            raise HTTPException(status_code=400, detail="Could not approve request")
        return {"status": "approved", "request_id": request_id}
    
    elif action.action == "reject":
        if not action.reason:
            raise HTTPException(
                status_code=400,
                detail="Reason required for rejection",
            )
        success = approval_gate.reject(
            request_id,
            "system",
            action.approver_email,
            action.reason,
        )
        if not success:
            raise HTTPException(status_code=400, detail="Could not reject request")
        return {"status": "rejected", "request_id": request_id}
    
    raise HTTPException(status_code=400, detail="Invalid action")


@router.get("/approvals/audit-trail")
async def get_audit_trail(days: int = Query(30, ge=1, le=90)):
    """Get approval audit trail."""
    approval_gate = get_approval_gate()
    trail = approval_gate.get_audit_trail(days=days)
    
    return {
        "total_entries": len(trail),
        "period_days": days,
        "entries": trail,
    }


@router.get("/approvals/{request_id}")
async def get_approval_status(request_id: str):
    """Get status of an approval request."""
    approval_gate = get_approval_gate()
    request = approval_gate.get_request(request_id)
    
    if not request:
        raise HTTPException(status_code=404, detail="Approval request not found")
    
    return ApprovalRequestDTO(
        request_id=request.request_id,
        query_type=request.query.query_type.value,
        provider=request.query.provider.value,
        amount=request.query.amount,
        user_email=request.requester_email,
        risk_level=request.risk_level.value,
        status=request.status,
        created_at=request.created_at,
        reason=request.reason,
    )


@router.get("/stats")
async def get_payment_stats(days: int = Query(30, ge=1, le=90)):
    """Get payment operation statistics."""
    approval_gate = get_approval_gate()
    trail = approval_gate.get_audit_trail(days=days)
    
    stats = {
        "period_days": days,
        "total_operations": len(trail),
        "approvals_requested": len([e for e in trail if e.get("type") == "approval_requested"]),
        "approvals_granted": len([e for e in trail if e.get("type") == "approval_granted"]),
        "approvals_rejected": len([e for e in trail if e.get("type") == "approval_rejected"]),
        "by_risk_level": {},
    }
    
    # Count by risk level
    for entry in trail:
        if risk := entry.get("risk_level"):
            if risk not in stats["by_risk_level"]:
                stats["by_risk_level"][risk] = 0
            stats["by_risk_level"][risk] += 1
    
    return stats
