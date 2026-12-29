import { Component, OnInit } from '@angular/core';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-admin-audit-logs',
  template: `
    <div class="sa-card">
      <h5 class="fw-bold mb-3">System Audit Logs</h5>
      <div class="table-responsive">
        <table class="table table-sm table-hover align-middle">
          <thead class="table-light">
            <tr><th>Timestamp</th><th>User</th><th>Action</th><th>Description</th><th>IP</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let log of logs">
              <td class="small text-muted">{{ log.createdAt | date:'medium' }}</td>
              <td>{{ log.user?.employeeId || 'SYSTEM' }}</td>
              <td><code>{{ log.action }}</code></td>
              <td>{{ log.description }}</td>
              <td class="small text-muted">{{ log.ipAddress || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class AdminAuditLogsComponent implements OnInit {
  logs: any[] = [];

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getAuditLogs(1, 50).subscribe((res) => (this.logs = res.items || []));
  }
}
