import { useEffect, useMemo, useState } from "react";
import{ Alert, Box, MenuItem, Paper, Table, TableBody, TableCell, TableContainer,
  TableRow, TableHead, TextField, Typography, CircularProgress
} from "@mui/material";
import type { Branch } from "../types/Branch";
import type { IncomeReport } from "../types/IncomeReport";
import api from "../services/api";

type SortField = "dayTotalIncome" | "paymentDate";
type SortDirection = "asc" | "desc";

const sortableColumns: Array<{ field: SortField; label: string }> = [
  { field: "dayTotalIncome", label: "Amount" },
  { field: "paymentDate", label: "Payment Date" }
];

export default function IncomePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [incomeData, setIncomeData] = useState<IncomeReport[]>([]);
  const [branchesLoaded, setBranchesLoaded] = useState(false);
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [branchId, setBranchId] = useState<number | "0">("0");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [sortDirection] = useState<SortDirection>("desc");
  const [sortField] = useState<SortField>("paymentDate");
  
  useEffect(() => {
    if (branchId === "0" && branches[0] !== undefined) {
      setBranchId(branches[0].id);
    }
  }, [branchId, branches]);

  const selectedBranchName = useMemo(
    () => branchId === "0" ? undefined : branches.find((branch) => branch.id === branchId)?.friendlyName,
    [branchId, branches]
  );

  const sortedData = useMemo(() => incomeData
    .filter((expense) => {
      const expenseDate = new Date(expense.paymentDate);

        return (month === "0" || expenseDate.getMonth() + 1 === Number(month))
        && (year === "0" || expenseDate.getFullYear() === Number(year));
    })
    .sort((a, b) => {
    const direction = sortDirection === "asc" ? 1 : -1;

    const dateA = new Date(a.paymentDate).getTime();
    const dateB = new Date(b.paymentDate).getTime();
    return (dateA - dateB) * direction;
    }), [incomeData, month, year, branchId, selectedBranchName, sortDirection, sortField]);

  const totalIncome = useMemo(
    () => sortedData.reduce((total, expense) => total + expense.dayTotalIncome, 0),
    [sortedData]
  );

  async function loadBranches() {
    try {
      const response = await api.get<Branch[]>("/Branch");
      setBranches(response.data);
      if (response.data.length > 0) {
        setBranchId(response.data[0].id);
      }

    } catch {
      setError("Could not load branches. Please try again.");
    }
    finally {
      setBranchesLoaded(true);
      setLoading(false);
    }
  }

  async function loadIncomeData(
    selectedYear: string,
    selectedMonth: string,
    selectedBranchId: number | "0"
  ) {
    try {
      const response = await api.get<IncomeReport[]>("/Reports/GetMonthlyIncomeReport", {
        params: {
          year: Number(selectedYear),
          month: Number(selectedMonth),
          branchId: selectedBranchId === "0" ? undefined : selectedBranchId,
          paymentMode: "U"
        }
      });
      console.log("Income data loaded:", response.data);
      setIncomeData(response.data || []);
    } catch (loadError) {
      console.error("Error fetching income data:", loadError);
      setError("Could not load income data. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBranches();
  }, []);

  useEffect(() => {
    if (branchesLoaded && branchId !== "0") {
      loadIncomeData(year, month, branchId);
    }
  }, [branchesLoaded, year, month, branchId]);

  return (
    <Box>
      <Paper
          sx={{
            p: { xs: 2.25, sm: 3 },
            mb: 2.5,
            borderRadius: 2,
            background: "linear-gradient(145deg, rgba(15,118,110,0.96), rgba(22,78,99,0.9))",
            color: "#fff"
          }}>
        <Box
          sx={{
            display: "flex",
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 2,
            alignItems: "center",
            justifyContent: "space-between"
          }}>
          <Box sx={{ flex: "1 1 auto", minWidth: 0 }}>
            <Typography
              variant="h5"
              component="h1"
              sx={{
                fontWeight: 800,
                textAlign: "left",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap"
              }}>
              Income Report 
            </Typography>
            {!loading && (
              <Box
                key={totalIncome}
                sx={{
                  display: "inline-flex",
                  alignItems: "baseline",
                  gap: 1,
                  mt: 0.75,
                  px: 1.25,
                  py: 0.6,
                  borderRadius: 1.5,
                  bgcolor: "rgba(255, 255, 255, 0.18)",
                  border: "1px solid rgba(255, 255, 255, 0.36)",
                  animation: "totalExpensePulse 700ms ease-out",
                  "@keyframes totalExpensePulse": {
                    "0%": { transform: "scale(1)", bgcolor: "rgba(255, 255, 255, 0.18)" },
                    "45%": { transform: "scale(1.06)", bgcolor: "rgba(255, 255, 255, 0.42)" },
                    "100%": { transform: "scale(1)", bgcolor: "rgba(255, 255, 255, 0.18)" }
                  }
                }}>
                <Typography variant="caption" sx={{ fontWeight: 700, letterSpacing: 0.4, textTransform: "uppercase" }}>
                  Total Income
                </Typography>
                <Typography variant="h6" component="output" sx={{ fontWeight: 800, lineHeight: 1.1 }}>
                  {totalIncome.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0, style: "currency", currency: "INR" })}
                </Typography>
              </Box>
            )}
          </Box>
          
        </Box>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {branchesLoaded && (
        <Paper sx={{ p: { xs: 2, sm: 2.5 }, mb: 2.5, borderRadius: 2, overflow: "hidden" }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2, minmax(0, 1fr))",
                md: "repeat(3, minmax(0, 1fr))"
              },
              gap: 1.5,
              alignItems: "center",
              width: "100%"
            }}>

            <TextField
              select label="Month" value={month}
              onChange={(event) => {
                setMonth(event.target.value);
                setLoading(true);
                setError("");
              }}
              fullWidth size="small">
              <MenuItem value="0">All</MenuItem>
              <MenuItem value="1">January</MenuItem>
              <MenuItem value="2">February</MenuItem>
              <MenuItem value="3">March</MenuItem>
              <MenuItem value="4">April</MenuItem>
              <MenuItem value="5">May</MenuItem>
              <MenuItem value="6">June</MenuItem>
              <MenuItem value="7">July</MenuItem>
              <MenuItem value="8">August</MenuItem>
              <MenuItem value="9">September</MenuItem>
              <MenuItem value="10">October</MenuItem>
              <MenuItem value="11">November</MenuItem>
              <MenuItem value="12">December</MenuItem>
            </TextField>
            <TextField
              select
              label="Year"
              value={year}
              onChange={(event) => {
                setYear(event.target.value);
                setLoading(true);
                setError("");
              }}
              fullWidth size="small">
              <MenuItem value="2026">2026</MenuItem>
              {/* <MenuItem value="2027">2027</MenuItem> */}
            </TextField>
            <TextField
              select
              label="Branch"
              value={branchId}
              onChange={(event) => {
                setBranchId(Number(event.target.value));
                setLoading(true);
                setError("");
              }}
              size="small"
              fullWidth>
              {branches.map((branch) => (
                <MenuItem key={branch.id} value={branch.id}>
                  {branch.friendlyName}
                </MenuItem>
              ))}
            </TextField>
          </Box>
        </Paper>
      )}

    {loading ? (
      <Box
        role="status"
        aria-live="polite"
        sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1.5, py: 4 }}>
        <CircularProgress size={24} aria-label="Refreshing income report" />
        <Typography>Refreshing income report...</Typography>
      </Box>
    ):(
      <TableContainer component={Paper} sx={{ width: "100%", overflowX: "auto", borderRadius: 2 }}>
        <Table sx={{ minWidth: { xs: 320, sm: 680 } }} aria-label="Income Report">
          <TableHead>
            <TableRow>
              {sortableColumns.map((column) => (
                <TableCell
                  key={column.field}
                  sortDirection={sortField === column.field ? sortDirection : false}
                  sx={{ fontWeight: 700, py: { xs: 1.25, sm: 1.5 } }}>
                  {column.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {sortedData.map((ph, index) => (
              <TableRow key={`${ph.paymentDate}-${index}`} hover>
                <TableCell sx={{ fontWeight: 600, py: { xs: 1, sm: 1.25 } }}>{ph.dayTotalIncome}</TableCell>
                <TableCell sx={{ py: { xs: 1, sm: 1.25 } }}>{String(new Date(ph.paymentDate).toLocaleDateString())}</TableCell>
              </TableRow>
            ))}

            {sortedData.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 6, color: "text.secondary" }}>
                  {incomeData.length === 0 ? "No records have been added yet." : "No income data match the selected filters."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    )}
      
    </Box>
  );
}
