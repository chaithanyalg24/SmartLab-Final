import React from 'react';
import { StudentLabSession } from '../../types';
import { Modal } from '../ui';
import { StudentDetailView } from './StudentDetailView';

interface StudentDetailModalProps {
  session: StudentLabSession | null;
  isOpen: boolean;
  onClose: () => void;
  onApproveMarks?: (sessionId: string, score: number, feedback: string) => void;
  onRunAiEvaluation?: (sessionId: string) => void;
}

export const StudentDetailModal: React.FC<StudentDetailModalProps> = ({
  session,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !session) return null;

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={`${session.studentName} (${session.usn})`}
      subtitle={`Semester ${session.semesterNumber} · ${session.batch} · ${session.experimentName}`}
      size="2xl"
    >
      <StudentDetailView studentId={session.studentId} embedded onBack={onClose} />
    </Modal>
  );
};
