# Welcome to your CDK TypeScript project

This is a blank project for CDK development with TypeScript.

The `cdk.json` file tells the CDK Toolkit how to execute your app.

## Useful commands

* `npm run build`   type-check the project
* `npm run watch`   watch for changes and type-check
* `npm run test`    perform the jest unit tests
* `npx cdk deploy`  deploy this stack to your default AWS account/region
* `npx cdk diff`    compare deployed stack with current state
* `npx cdk synth`   emits the synthesized CloudFormation template

Snyder Mendes : snydermendes, Gaming PC
Emil Muzafarov : TheKnight55
Deni Jordhani : git-alias-1, git-alias-2, ...
Stephen Garrett : git-alias-1, git-alias-2, ...

Our use cases:

1. Login Organization            | - Emil
    To test, use email: login@donazion.com and password: peak
    Select Organization from the dropdown menu and press "Log In"


2. Show Dashboard Orgnization    | - Stephen
    going to the /organization/ page will show all of the catagroes and there catgory items and buttons to add more and go to the list DC and the change password

3. Add Category	                 | - Emil
    To test, type the name of the category into the white input field to the left of "Add Category" button. Then, click "Add Category"


4. Upload Category Items	     | - Snyder & Emil
    To test, go the the "Organization" page, and click the input to choose a file. Select the csv file from your computer and click "Bulk Upload Items". The csv file must be in the format name,minPrice,maxPrice without spaces. The first line must be name,minPrice,maxPrice and the following lines after that first one must follow that format with the actual values. An example test.csv file is provided.
    
    Once all the data is in, you can check the console for the status code and what it means.
    Since you can add multiple items at once, there can be status code 200, 207, or 400.

    Status Code: 200
    All items where added to the database correctly

    Status Code: 207
    Some items where added, but one or more items also failed
    The items that had no issues will still be added, but you can see which items faild and for what in the error field

    Status Code: 400
    All items failed, nothing happened


5. Register DonationCenter	     | - Deni


6. DC: Login DonationCenter	     | - Snyder
    To test with an existing donation center, use email: food.pantry@gmail.com and password: password123
    Select Donation Center from the dropdown menu and press "Log In"

    
7. Remove DonationCenter	     | - Deni

8. List DonationCenters Org	     | - Stephen
    To test, clicking the "List Donation Centers" on the organiztion dash page will show the pagination list of the donation centers name, address, email, total items, and inventory value.

9. Remove Category               | - Emil
    To test, click "Remove Category" for the desired category


11. Change password              | - Emil
    To test, click "Change Password" on organization dashboard and fill in the username (email) used to register the organization.
    Enter and confirm the new password in the input fields, and click "Set Password". You can click close when done.
    On the login page, select "Organization" from the drop down after "Login as:" text and follow the same steps.


12. Remove Category Item	     | - Snyder
    To test, go to the "Organization" page and click the "Remove" button on a category item.


13. Edit Category Item	         | - Snyder
    To test, go to the "Organization" page and click the "Edit" button on a category item.
    You will then be prompted to give all the necessary information for the edit, the only thing that cannot be edited is the category. If the cancel button is clicked, the operation will not work. 
    But if the input field is left blank and the user presses OK, that field will be replaced with that current item's field. 
    For example, if the user left the name blank when prompted and hit ok, the front will save it as the item's current name.

14. Show DC Dashboard

15. List Inventory

16. Remove WishList item

17. Map Donation Centers         | - Stephen
    To test, go to the donor page and click the "Find by Map" and that will take you to donor/donation-centers-map where typing a zipcode and clicking search will move the map to said zipcode and clicking on a blue location icon will show that donation centers information, if a doncation center has invaild Lat and Long coorinates it will not show.


18. Prepare Box                  | - Emil
    To test, click "continue as donor" to access the donor dashboard.
    Next, click "Prepare Box" and enter the name of the donation center in the input field next to "Box to:". Use 


19. Add Item
    Once the the name of the donation center is entered to prepare a box, to test adding an item enter an existing category in the Donazion organization. You can click "See available category items" to see a list of existing categories. Once a valid category is entered, an item and market value inputs will appear. Enter the relevant information into them and click "Add Item". Once an item has been added, it will appear below the "Prepare Box" button.


20. Remove Item
    Once an item has been added, to test removing it click "Remove Item".


21. Complete Box Donation
    Once there are item(s) in the box, to test completing donation click "Complete Box Donation" with the input field next to "Box to:" containing the name of the donation center.


22. Search Donation Centers by wishlist | - Stephen
    To test, go to the donor page and click the "Find by Wishlist" and that will take you to donor/donation-centers-wishlist clicking on the box and typing a correct letter will show the wishlist items with that letter, clicking the item in the drop down will add it to the search of any DC with any of the items. clicking serach will show/update the pagination list

23. Add WishList item

23. List DonationCenters Don     | - Stephen
    To test, go to the donor page and click the "Find by List" and that will take you to donor/donation-centers-list which shows all of the donation centers name, address, and email in a pagination list.
    
