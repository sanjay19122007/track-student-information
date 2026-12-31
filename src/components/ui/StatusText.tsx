interface StatusTextProps {
  status: string;
}

const statusMap: Record<string, { label: string; color: string }> = {
  active: { label: 'Active', color: 'text-[#15803D]' },
  graduated: { label: 'Graduated', color: 'text-[#1E40AF]' },
  on_leave: { label: 'On leave', color: 'text-[#B45309]' },
  suspended: { label: 'Suspended', color: 'text-[#B91C1C]' },
  inactive: { label: 'Inactive', color: 'text-[#64748B]' },
  invited: { label: 'Invited', color: 'text-[#B45309]' },
  disabled: { label: 'Disabled', color: 'text-[#B91C1C]' },
};

export function StatusText({ status }: StatusTextProps) {
  const config = statusMap[status] ?? {
    label: status.replaceAll('_', ' '),
    color: 'text-[#475569]',
  };
  return (
    <span className={`text-xs font-semibold whitespace-nowrap ${config.color}`}>
      {config.label}
    </span>
  );
}
