import { DataSource, EntitySubscriberInterface, EventSubscriber, RemoveEvent, UpdateEvent } from 'typeorm';

import { AuditLog } from './audit-log.entity';

@EventSubscriber()
export class AuditLogSubscriber implements EntitySubscriberInterface<AuditLog> {
  constructor(dataSource: DataSource) {
    dataSource.subscribers.push(this);
  }

  listenTo(): typeof AuditLog {
    return AuditLog;
  }

  beforeUpdate(_event: UpdateEvent<AuditLog>): never {
    throw new Error('audit_logs are append-only');
  }

  beforeRemove(_event: RemoveEvent<AuditLog>): never {
    throw new Error('audit_logs are append-only');
  }
}
