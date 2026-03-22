# -*- coding: utf-8 -*-
"""Payment approval gate middleware for sensitive operations.

Implements approval workflows for high-risk payment operations.
Tracks all approval requests and provides audit trail.
"""

import json
import os
from datetime import datetime, timedelta
from typing import Optional, List, Dict
from pathlib import Path
from .payment_tools import (
    PaymentApprovalRequest,
    PaymentRiskLevel,
    APPROVAL_REQUIRED_FOR,
)


class ApprovalGate:
    """Manages payment operation approvals with audit trail."""
    
    def __init__(self, approval_db_path: Optional[str] = None):
        """Initialize approval gate with JSONL-based persistence."""
        if approval_db_path is None:
            approval_db_path = os.path.expanduser("~/.copaw/payment_approvals.jsonl")
        
        self.db_path = approval_db_path
        Path(self.db_path).parent.mkdir(parents=True, exist_ok=True)
        Path(self.db_path).touch(exist_ok=True)
    
    def requires_approval(self, risk_level: PaymentRiskLevel) -> bool:
        """Check if operation requires approval."""
        return risk_level in APPROVAL_REQUIRED_FOR
    
    def request_approval(
        self,
        request: PaymentApprovalRequest,
        notify_approvers: bool = True,
    ) -> str:
        """Submit approval request.
        
        Returns: request_id
        """
        # Save to approval log
        entry = {
            "type": "approval_requested",
            "timestamp": datetime.now().isoformat(),
            "request": request.model_dump(),
        }
        self._append_log(entry)
        
        if notify_approvers:
            self._notify_approvers(request)
        
        return request.request_id
    
    def approve(
        self,
        request_id: str,
        approver_id: str,
        approver_email: str,
    ) -> bool:
        """Approve a payment operation."""
        request = self.get_request(request_id)
        if not request:
            return False
        
        if request.status != "pending":
            return False  # Already processed
        
        request.status = "approved"
        request.approved_by = approver_email
        request.approval_timestamp = datetime.now().isoformat()
        
        # Log approval
        entry = {
            "type": "approval_granted",
            "timestamp": datetime.now().isoformat(),
            "request_id": request_id,
            "approver": approver_email,
            "risk_level": request.risk_level.value,
            "amount": request.query.amount,
        }
        self._append_log(entry)
        
        return True
    
    def reject(
        self,
        request_id: str,
        rejector_id: str,
        rejector_email: str,
        reason: str,
    ) -> bool:
        """Reject a payment operation."""
        request = self.get_request(request_id)
        if not request:
            return False
        
        if request.status != "pending":
            return False
        
        request.status = "rejected"
        request.rejection_reason = reason
        
        # Log rejection
        entry = {
            "type": "approval_rejected",
            "timestamp": datetime.now().isoformat(),
            "request_id": request_id,
            "rejector": rejector_email,
            "reason": reason,
            "risk_level": request.risk_level.value,
        }
        self._append_log(entry)
        
        return True
    
    def get_request(self, request_id: str) -> Optional[PaymentApprovalRequest]:
        """Retrieve an approval request."""
        with open(self.db_path, "r", encoding="utf-8") as f:
            for line in f:
                entry = json.loads(line)
                if entry.get("type") == "approval_requested":
                    req_data = entry.get("request", {})
                    if req_data.get("request_id") == request_id:
                        return PaymentApprovalRequest(**req_data)
        return None
    
    def get_pending_requests(self) -> List[PaymentApprovalRequest]:
        """Get all pending approval requests."""
        pending = []
        with open(self.db_path, "r", encoding="utf-8") as f:
            for line in f:
                entry = json.loads(line)
                if entry.get("type") == "approval_requested":
                    req_data = entry.get("request", {})
                    req = PaymentApprovalRequest(**req_data)
                    if req.status == "pending" and not req.is_expired():
                        pending.append(req)
        return pending
    
    def get_audit_trail(
        self,
        days: int = 30,
    ) -> List[Dict]:
        """Get audit trail for approval operations."""
        cutoff = datetime.now() - timedelta(days=days)
        trail = []
        
        with open(self.db_path, "r", encoding="utf-8") as f:
            for line in f:
                entry = json.loads(line)
                try:
                    entry_time = datetime.fromisoformat(entry["timestamp"])
                    if entry_time > cutoff:
                        trail.append(entry)
                except (ValueError, KeyError):
                    continue
        
        return sorted(trail, key=lambda x: x.get("timestamp", ""), reverse=True)
    
    def cleanup_expired(self) -> int:
        """Remove expired approval requests (>90 days old).
        
        Returns: number of entries removed
        """
        cutoff = datetime.now() - timedelta(days=90)
        kept_lines = []
        removed_count = 0
        
        with open(self.db_path, "r", encoding="utf-8") as f:
            for line in f:
                try:
                    entry = json.loads(line)
                    entry_time = datetime.fromisoformat(entry.get("timestamp", ""))
                    if entry_time > cutoff:
                        kept_lines.append(line)
                    else:
                        removed_count += 1
                except (ValueError, KeyError):
                    kept_lines.append(line)
        
        with open(self.db_path, "w", encoding="utf-8") as f:
            f.writelines(kept_lines)
        
        return removed_count
    
    def _append_log(self, entry: Dict) -> None:
        """Append entry to JSONL log."""
        with open(self.db_path, "a", encoding="utf-8") as f:
            f.write(json.dumps(entry) + "\n")
    
    def _notify_approvers(self, request: PaymentApprovalRequest) -> None:
        """Send notification to approvers (placeholder).
        
        In production, this would integrate with Discord/email.
        """
        # Placeholder: Log notification
        notification = {
            "type": "approval_notification_sent",
            "timestamp": datetime.now().isoformat(),
            "request_id": request.request_id,
            "requester": request.requester_email,
            "risk_level": request.risk_level.value,
            "amount": request.query.amount,
            "description": f"Requested {request.query.query_type.value} on {request.query.provider.value}",
        }
        self._append_log(notification)


# Global approval gate instance
_approval_gate: Optional[ApprovalGate] = None


def get_approval_gate() -> ApprovalGate:
    """Get or create global approval gate instance."""
    global _approval_gate
    if _approval_gate is None:
        _approval_gate = ApprovalGate()
    return _approval_gate
