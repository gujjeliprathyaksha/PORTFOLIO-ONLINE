export default function DataTable({ columns, rows, rowKey = 'id' }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead><tr>{columns.map((column) => <th key={column.key || column.header} className="border-b border-border p-3 text-left text-muted">{column.header}</th>)}</tr></thead>
        <tbody>{rows.map((row) => (
          <tr key={row[rowKey]}>{columns.map((column) => <td key={column.key || column.header} className="border-b border-border p-3">{typeof column.render === 'function' ? column.render(row) : row[column.key]}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  )
}
