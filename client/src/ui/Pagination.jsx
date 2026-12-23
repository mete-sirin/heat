import Button from "./Button";
import Icon from "./Icon";

export default function Pagination({ pagination, onPageChange }) {
  if (pagination.totalPages <= 1) return null;

  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3">
      <Button
        size="sm"
        variant="secondary"
        disabled={!pagination.hasPrevPage}
        onClick={() => onPageChange(pagination.currentPage - 1)}
      >
        <Icon name="chevronLeft" className="h-4 w-4" />
        Previous
      </Button>
      <span className="num-meta">
        {pagination.currentPage} of {pagination.totalPages}
      </span>
      <Button
        size="sm"
        variant="secondary"
        disabled={!pagination.hasNextPage}
        onClick={() => onPageChange(pagination.currentPage + 1)}
      >
        Next
        <Icon name="chevronRight" className="h-4 w-4" />
      </Button>
    </nav>
  );
}
