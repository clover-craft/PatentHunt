import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { DollarSign, TrendingUp, Link as LinkIcon } from "lucide-react";
import { Link } from "wouter";

export default function ExpertEarnings() {
  // Mock payment data - empty for now
  const payments: any[] = [];
  const totalEarnings = 0.00;

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-semibold text-foreground" data-testid="text-earnings-title">Earnings</h1>
          <p className="text-lg text-muted-foreground mt-1" data-testid="text-total-earnings">
            Your total earnings to date are <span className="font-semibold text-foreground">${totalEarnings.toFixed(2)}</span>
          </p>
        </div>
        <Button variant="outline" data-testid="button-connect-provider">
          Connect Provider
        </Button>
      </div>

      {/* Quick Link */}
      <Card className="mb-6 bg-primary/5 border-primary/20">
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <DollarSign className="w-6 h-6 text-primary" />
              <div>
                <p className="font-medium text-foreground">Ready to earn more?</p>
                <p className="text-sm text-muted-foreground">Explore open opportunities and apply today</p>
              </div>
            </div>
            <Link href="/experts/opportunities">
              <Button data-testid="button-explore-opportunities">
                <LinkIcon className="w-4 h-4 mr-2" />
                Explore Open Roles
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Earnings Over Time */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Earnings Over Time
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center bg-muted/30 rounded-lg" data-testid="chart-earnings-placeholder">
            <p className="text-muted-foreground">Chart will appear here once you have earnings</p>
          </div>
        </CardContent>
      </Card>

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <CardTitle>Payments</CardTitle>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <div className="py-16 text-center">
              <DollarSign className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2" data-testid="text-empty-payments">No payment history yet</h3>
              <p className="text-sm text-muted-foreground mb-6">
                Your payment history will appear here once you complete your first contract
              </p>
              <Link href="/experts/opportunities">
                <Button data-testid="button-view-opportunities">
                  View Open Opportunities
                </Button>
              </Link>
            </div>
          ) : (
            <Table data-testid="table-payments">
              <TableHeader>
                <TableRow>
                  <TableHead data-testid="th-payout-date">Payout Date</TableHead>
                  <TableHead data-testid="th-type">Type</TableHead>
                  <TableHead data-testid="th-description">Description</TableHead>
                  <TableHead data-testid="th-status">Status</TableHead>
                  <TableHead className="text-right" data-testid="th-hours">Hours</TableHead>
                  <TableHead className="text-right" data-testid="th-earned">Earned</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment, index) => (
                  <TableRow key={index} data-testid={`row-payment-${index}`}>
                    <TableCell>{payment.date}</TableCell>
                    <TableCell>{payment.type}</TableCell>
                    <TableCell>{payment.description}</TableCell>
                    <TableCell>
                      <Badge variant={payment.status === "paid" ? "default" : "secondary"}>
                        {payment.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{payment.hours}</TableCell>
                    <TableCell className="text-right font-medium">${payment.amount.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
        <Card>
          <CardContent className="py-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-foreground" data-testid="text-stat-total-earned">$0.00</div>
              <div className="text-sm text-muted-foreground mt-1">Total Earned</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="py-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-foreground" data-testid="text-stat-pending">$0.00</div>
              <div className="text-sm text-muted-foreground mt-1">Pending Payouts</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="py-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-foreground" data-testid="text-stat-this-month">$0.00</div>
              <div className="text-sm text-muted-foreground mt-1">This Month</div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
