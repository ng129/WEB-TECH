<?php
 
session_start();
 
if(!isset($_SESSION["id"]))
{
header("Location: login.php");
}
 
include("db.php");
 
$id=$_SESSION["id"];
 
$sql="SELECT * FROM student WHERE ID='$id'";
 
$result=mysqli_query($conn,$sql);
 
$row=mysqli_fetch_assoc($result);
 
?>
 
<!DOCTYPE html>
 
<html>
 
<head>
 
<title>View Profile</title>
 
</head>
 
<body>
 
<h1 align="center">
 
View Profile
 
</h1>
 
<hr>
 
<table border="1" align="center" cellpadding="10">
 
<tr>
 
<td>ID</td>
 
<td>
 
<?php echo $row["ID"]; ?>
 
</td>
 
</tr>
 
<tr>
 
<td>Username</td>
 
<td>
 
<?php echo $row["Username"]; ?>
 
</td>
 
</tr>
 
<tr>
 
<td>Age</td>
 
<td>
 
<?php echo $row["Age"]; ?>
 
</td>
 
</tr>
 
<tr>
 
<td>Department</td>
 
<td>
 
<?php echo $row["Dept"]; ?>
 
</td>
 
</tr>
 
</table>
 
<br>
 
<center>
 
<a href="dashboard.php">
 
<input type="button" value="Back">
 
</a>
 
</center>
 
<hr>
 
<p align="center">
 
Copyright &copy;
<?php echo date("Y");?>
 
</p>
 
</body>
 
</html>