<?php
 
session_start();
 
if(!isset($_SESSION["id"]))
{
header("Location: login.php");
}
 
include("db.php");
 
$message="";
 
if(isset($_POST["delete"]))
{
 
$id=$_POST["id"];
 
$sql="DELETE FROM student
WHERE ID='$id'";
 
if(mysqli_query($conn,$sql))
{
$message="Student Deleted Successfully";
}
else
{
$message="Delete Failed";
}
 
}
 
?>
 
<!DOCTYPE html>
 
<html>
 
<head>
 
<title>Delete Student</title>
 
</head>
 
<body>
 
<h1 align="center">
 
Delete Student
 
</h1>
 
<hr>
 
<form method="post">
 
Student ID
 
<br>
 
<input
type="number"
name="id">
 
<br><br>
 
<input
type="submit"
name="delete"
value="Delete">
 
<a href="dashboard.php">
 
<input
type="button"
value="Back">
 
</a>
 
<br><br>
 
<span style="color:red;">
 
<?php echo $message; ?>
 
</span>
 
</form>
 
<hr>
 
<table border="1" cellpadding="10">
 
<tr>
 
<th>ID</th>
 
<th>Username</th>
 
<th>Age</th>
 
<th>Department</th>
 
</tr>
 
<?php
 
$sql="SELECT * FROM student";
 
$result=mysqli_query($conn,$sql);
 
while($row=mysqli_fetch_assoc($result))
{
 
?>
 
<tr>
 
<td><?php echo $row["ID"]; ?></td>
 
<td><?php echo $row["Username"]; ?></td>
 
<td><?php echo $row["Age"]; ?></td>
 
<td><?php echo $row["Dept"]; ?></td>
 
</tr>
 
<?php
 
}
 
?>
 
</table>
 
<hr>
 
<p align="center">
 
Copyright &copy;
 
<?php echo date("Y");?>
 
</p>
 
</body>
 
</html>